// Packs the makers' robot CAD into frontend/public/robot-models/<kind>.bin.
// Needed only to change the models themselves:
//
//   git clone https://github.com/google-deepmind/mujoco_menagerie
//   git -C mujoco_menagerie checkout 0b8773ab17a2472e819ac366cd9f73d4df352435
//   bun frontend/scripts/robot-models/bake.ts mujoco_menagerie [output folder]
//
// Bodies are picked and coloured by rules.ts, simplified to within 0.2 mm and
// packed; src/three/looks/robot-file.ts describes the format and reads it.
// Keep NOTICE.txt beside the models true to what is changed here.
import { mkdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import type { RobotKind } from "../../src/lib/robot-art";
import type { RobotMaterial } from "../../src/three/looks/robot-file";
import { type Mesh, type Vec3, areaNormal, dot, islands, point, readMesh, unit } from "./mesh";
import { type Link, readLinks } from "./mjcf";
import { type PatchNormals, positionKey } from "./repair";
import { RULES, repair, visor } from "./rules";

const [source, out = `${import.meta.dir}/../../public/robot-models`] = process.argv.slice(2);
if (!source) throw new Error("usage: bake.ts <mujoco_menagerie checkout> [output folder]");

const TOLERANCE = 0.0002;
// Faces meeting at less than 38 degrees shade as one smooth surface.
const CREASE = 0.788;

const ROBOTS: Record<RobotKind, { dir: string; model: string; axisOf: (jointClass?: string) => number[] }> = {
    humanoid: { dir: "unitree_g1", model: "g1.xml", axisOf: () => [0, 0, 1] },
    quadruped: { dir: "unitree_go2", model: "go2.xml", axisOf: (c) => (c === "abduction" ? [1, 0, 0] : [0, 1, 0]) },
    robot_arm: { dir: "i2rt_yam", model: "yam.xml", axisOf: () => [0, 0, 1] },
};

// Vertex normals of the full mesh, so the simplified one keeps its shading.
function shading({ points, faces }: Mesh) {
    const normals: Vec3[] = [];
    const around = new Map<number, number[]>();
    for (let t = 0; t < faces.length / 3; t++) {
        const face = faces.slice(3 * t, 3 * t + 3);
        const [a, b, c] = face.map((v) => point(points, v));
        normals.push(unit(areaNormal(a, b, c)));
        for (const v of face) around.set(v, [...(around.get(v) ?? []), t]);
    }
    const angle = (t: number, v: number) => {
        const at = point(points, v);
        const [a, b] = faces
            .slice(3 * t, 3 * t + 3)
            .filter((w) => w !== v)
            .map((w) => unit(point(points, w).map((x, k) => x - at[k]) as Vec3));
        return Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    };
    // The normal at vertex v on the side that faces `towards`.
    return (v: number, towards: Vec3): Vec3 => {
        const near = around.get(v) as number[];
        let best = towards;
        let closest = -2;
        for (const t of near) {
            const d = dot(normals[t], towards);
            if (d > closest) {
                closest = d;
                best = normals[t];
            }
        }
        const sum: Vec3 = [0, 0, 0];
        for (const t of near) {
            if (dot(normals[t], best) < CREASE) continue;
            const weight = angle(t, v);
            for (const k of [0, 1, 2]) sum[k] += normals[t][k] * weight;
        }
        return Math.hypot(...sum) > 1e-6 ? unit(sum) : best;
    };
}

interface Simple extends Mesh {
    // Signed bytes, three per vertex.
    normals: number[];
}

function simplify(mesh: Mesh, patched?: PatchNormals): Simple {
    const shade = shading(mesh);
    const [kept] = MeshoptSimplifier.simplify(Uint32Array.from(mesh.faces), Float32Array.from(mesh.points), 3, 0, TOLERANCE, ["ErrorAbsolute"]);
    const seen = new Map<string, number>();
    const result: Simple = { points: [], normals: [], faces: [] };
    for (let t = 0; t < kept.length; t += 3) {
        const face = [kept[t], kept[t + 1], kept[t + 2]];
        const [a, b, c] = face.map((v) => point(mesh.points, v));
        const n = areaNormal(a, b, c);
        if (Math.hypot(...n) < 1e-12) continue;
        for (const v of face) {
            const at = point(mesh.points, v);
            const normal = (patched?.get(positionKey(at)) ?? shade(v, unit(n))).map((x) => Math.round(x * 127));
            // A vertex splits where its faces' normals differ visibly.
            const key = `${v}:${normal.map((x) => x >> 3)}`;
            let id = seen.get(key);
            if (id === undefined) {
                id = result.points.length / 3;
                seen.set(key, id);
                result.points.push(...at);
                result.normals.push(...normal);
            }
            result.faces.push(id);
        }
    }
    return result;
}

// Order vertices as the faces use them, which packs smaller.
function reorder(mesh: Simple): Simple {
    const faces = Uint32Array.from(mesh.faces);
    const [order, count] = MeshoptEncoder.reorderMesh(faces, true, true);
    const points = new Array<number>(count * 3);
    const normals = new Array<number>(count * 3);
    order.forEach((to, from) => {
        if (to >= count) return;
        for (let k = 0; k < 3; k++) {
            points[3 * to + k] = mesh.points[3 * from + k];
            normals[3 * to + k] = mesh.normals[3 * from + k];
        }
    });
    return { points, normals, faces: [...faces] };
}

// Each number is stored as the step from the one `stride` places before it,
// which gzip packs well.
function steps<T extends Uint16Array | Int8Array>(values: number[], stride: number, Kind: { new (n: number): T }): Buffer {
    const packed = new Kind(values.length);
    for (let i = 0; i < values.length; i++) packed[i] = values[i] - (i < stride ? 0 : values[i - stride]);
    return Buffer.from(packed.buffer as ArrayBuffer);
}

const round = (v: number) => +v.toFixed(6);

// The meshes of one robot, packed end to end, and their directory.
class Pack {
    readonly meshes: Record<string, unknown>[] = [];
    private readonly chunks: Buffer[] = [];
    private length = 0;

    private put(chunk: Buffer): number {
        const at = this.length;
        const pad = (4 - (chunk.length % 4)) % 4;
        this.chunks.push(chunk, Buffer.alloc(pad));
        this.length += chunk.length + pad;
        return at;
    }

    add({ points, normals, faces }: Simple): number {
        const verts = points.length / 3;
        if (verts > 65535) throw new Error(`${verts} vertices do not fit 16-bit indices`);
        const axis = (k: number) => points.filter((_, i) => i % 3 === k);
        const least = (v: number[]) => v.reduce((a, b) => Math.min(a, b));
        const most = (v: number[]) => v.reduce((a, b) => Math.max(a, b));
        const lo = [0, 1, 2].map((k) => least(axis(k)));
        const size = [0, 1, 2].map((k) => most(axis(k)) - lo[k] || 1e-6);
        const grid = points.map((v, i) => Math.round(((v - lo[i % 3]) / size[i % 3]) * 16383));
        this.meshes.push({
            lo: lo.map(round),
            size: size.map(round),
            verts,
            tris: faces.length / 3,
            at: this.put(steps(grid, 3, Uint16Array)),
            nor: this.put(steps(normals, 3, Int8Array)),
            idx: this.put(steps(faces, 1, Uint16Array)),
        });
        return this.meshes.length - 1;
    }

    file(nodes: unknown[]): Buffer {
        const head = Buffer.from(JSON.stringify({ nodes, meshes: this.meshes }));
        const pad = (4 - ((4 + head.length) % 4)) % 4;
        const size = Buffer.alloc(4);
        size.writeUInt32LE(head.length + pad);
        return gzipSync(Buffer.concat([size, head, Buffer.alloc(pad, 32), ...this.chunks]), { level: 9 });
    }
}

// One of the maker's files as one mesh per material.
async function bodies(kind: RobotKind, file: string): Promise<[RobotMaterial, Simple][]> {
    const mesh = await readMesh(`${source}/${ROBOTS[kind].dir}/assets/${file}`);
    const patched: PatchNormals = new Map();
    repair(kind, file, mesh, patched);
    const byMaterial = new Map<RobotMaterial, number[]>();
    islands(mesh).forEach((body, i) => {
        const mat = RULES[kind](file.replace(/\.\w+$/, ""), body, i);
        if (mat) byMaterial.set(mat, (byMaterial.get(mat) ?? []).concat(body.faces));
    });
    if (file === "head_link.STL") byMaterial.set("glass", visor(mesh));
    return [...byMaterial].map(([mat, faces]) => {
        const used = new Map<number, number>();
        const points: number[] = [];
        const local = faces.map((v) => {
            let id = used.get(v);
            if (id === undefined) {
                id = used.size;
                used.set(v, id);
                points.push(...point(mesh.points, v));
            }
            return id;
        });
        return [mat, reorder(simplify({ points, faces: local }, mat === "shell" ? patched : undefined))];
    });
}

// Right-hand parts are drawn as mirrored left-hand ones.
function leftHand(file: string): { file: string; mirror: boolean } {
    const left = file.replace(/^right_/, "left_").replace(/_mirror(_\d\.obj)$/, "$1");
    return { file: left, mirror: left !== file };
}

async function bake(kind: RobotKind): Promise<Buffer> {
    const { dir, model, axisOf } = ROBOTS[kind];
    const links = readLinks(await Bun.file(`${source}/${dir}/${model}`).text(), axisOf);
    const pack = new Pack();
    const packed = new Map<string, { mesh: number; mat: RobotMaterial }[]>();
    const pieces = async ({ geoms }: Link) => {
        const list: Record<string, unknown>[] = [];
        for (const geom of geoms) {
            const { file, mirror } = leftHand(geom.file);
            let own = packed.get(file);
            if (!own) {
                own = (await bodies(kind, file)).map(([mat, mesh]) => ({ mesh: pack.add(mesh), mat }));
                packed.set(file, own);
            }
            for (const piece of own)
                list.push({
                    ...piece,
                    ...(mirror && { mirror }),
                    ...(geom.pos.some(Boolean) && { pos: geom.pos }),
                    ...(geom.quat[0] < 1 && { quat: geom.quat.map(round) }),
                });
        }
        return list;
    };
    const nodes: Record<string, unknown>[] = [];
    for (const link of links)
        nodes.push({
            name: link.name,
            parent: link.parent,
            pos: link.pos,
            quat: link.quat.map(round),
            ...(link.joint && { joint: link.joint.name, axis: link.joint.axis }),
            ...(link.joint?.slide && { slide: true }),
            pieces: await pieces(link),
        });
    return pack.file(nodes);
}

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
await mkdir(out, { recursive: true });
for (const kind of Object.keys(ROBOTS) as RobotKind[]) {
    const file = await bake(kind);
    await Bun.write(`${out}/${kind}.bin`, file);
    console.log(`${kind}: ${Math.round(file.length / 1024)} KB`);
}
