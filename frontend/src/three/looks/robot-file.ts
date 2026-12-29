import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Uint32BufferAttribute, Vector3 } from "three";
import type { RobotKind } from "../../lib/robot-art";

// The robots are the makers' own published CAD, simplified and packed (see
// public/robot-models/NOTICE.txt): a JSON header with the joint tree, then
// 14-bit positions, 8-bit normals and 16-bit indices per mesh, each stored as
// the step from the value before it, all gzipped. Metres, z up.

export type RobotMaterial = "shell" | "dark" | "joint" | "metal" | "glass" | "rubber";

interface Piece {
    mesh: number;
    mat: RobotMaterial;
    mirror?: boolean;
    pos?: number[];
    quat?: number[];
}

interface Node {
    name: string;
    parent: number;
    pos: number[];
    quat: number[];
    joint?: string;
    axis?: number[];
    slide?: boolean;
    pieces: Piece[];
}

interface PackedMesh {
    lo: [number, number, number];
    size: [number, number, number];
    verts: number;
    tris: number;
    at: number;
    nor: number;
    idx: number;
}

export interface RobotFile {
    nodes: Node[];
    meshes: PackedMesh[];
    data: ArrayBuffer;
    base: number;
}

// Undo the stepping: every value adds to the one `stride` places back. The
// typed array wraps on overflow exactly as the packer did.
function unstep<T extends Uint16Array | Int8Array>(a: T, stride: number): T {
    for (let i = stride; i < a.length; i++) a[i] = (a[i] as number) + (a[i - stride] as number);
    return a;
}

export async function parseRobot(packed: ArrayBuffer): Promise<RobotFile> {
    const data = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const length = new DataView(data).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Pick<RobotFile, "nodes" | "meshes">;
    const base = 4 + length;
    for (const m of head.meshes) {
        unstep(new Uint16Array(data, base + m.at, m.verts * 3), 3);
        unstep(new Int8Array(data, base + m.nor, m.verts * 3), 3);
        unstep(new Uint16Array(data, base + m.idx, m.tris * 3), 1);
    }
    return { ...head, data, base };
}

const files = new Map<RobotKind, Promise<RobotFile>>();

export function loadRobot(kind: RobotKind): Promise<RobotFile> {
    let file = files.get(kind);
    if (!file) {
        file = fetch(`/robot-models/${kind}.bin`).then(async (r) => {
            if (!r.ok) throw new Error(`robot model ${kind}: ${r.status}`);
            return parseRobot(await r.arrayBuffer());
        });
        // A failed download is retried the next time the robot is shown.
        file.catch(() => files.delete(kind));
        files.set(kind, file);
    }
    return file;
}

// Joint angles in radians (finger slides in metres), by joint name.
export type Pose = Record<string, number>;

const placed = (pos: number[] = [0, 0, 0], [w, x, y, z]: number[] = [1, 0, 0, 0]) =>
    new Matrix4().compose(new Vector3(...pos), new Quaternion(x, y, z, w), new Vector3(1, 1, 1));

// Where every link sits in the scene: millimetres, y up, facing +x.
export function linkFrames(file: RobotFile, pose: Pose): Map<string, Matrix4> {
    const root = new Matrix4().makeRotationX(-Math.PI / 2).multiply(new Matrix4().makeScale(1000, 1000, 1000));
    const at: Matrix4[] = [];
    const named = new Map<string, Matrix4>();
    for (const n of file.nodes) {
        const m = (n.parent < 0 ? root : (at[n.parent] as Matrix4)).clone().multiply(placed(n.pos, n.quat));
        const q = n.joint ? (pose[n.joint] ?? 0) : 0;
        if (q && n.axis) {
            const axis = new Vector3(...n.axis);
            m.multiply(n.slide ? new Matrix4().makeTranslation(axis.multiplyScalar(q)) : new Matrix4().makeRotationAxis(axis, q));
        }
        at.push(m);
        named.set(n.name, m);
    }
    return named;
}

export interface PlacedPiece {
    link: string;
    mat: RobotMaterial;
    geometry: BufferGeometry;
}

// Every piece of the robot as geometry in the scene's own frame.
export function placePieces(file: RobotFile, frames: Map<string, Matrix4>): PlacedPiece[] {
    return file.nodes.flatMap((n) =>
        n.pieces.map(({ mesh, mat, mirror, pos, quat }) => {
            const p = file.meshes[mesh] as PackedMesh;
            const points = new Uint16Array(file.data, file.base + p.at, p.verts * 3);
            const position = Float32Array.from(points, (v, i) => (p.lo[i % 3] as number) + (v / 16383) * (p.size[i % 3] as number));
            const normal = Float32Array.from(new Int8Array(file.data, file.base + p.nor, p.verts * 3), (v) => v / 127);
            const index = Uint32Array.from(new Uint16Array(file.data, file.base + p.idx, p.tris * 3));
            const m = (frames.get(n.name) as Matrix4).clone().multiply(placed(pos, quat));
            if (mirror) {
                m.multiply(new Matrix4().makeScale(1, -1, 1));
                // A mirror turns triangles inside out; swap two corners back.
                for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1] as number, index[i] as number];
            }
            const geometry = new BufferGeometry();
            geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
            geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
            geometry.setIndex(new Uint32BufferAttribute(index, 1));
            geometry.applyMatrix4(m);
            return { link: n.name, mat, geometry };
        }),
    );
}
