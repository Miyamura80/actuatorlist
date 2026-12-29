// Triangle meshes as flat arrays, and the few vector helpers the packer needs.

export type Vec3 = [number, number, number];

export interface Mesh {
    // x, y, z per vertex, in metres.
    points: number[];
    // Three vertex indices per triangle.
    faces: number[];
}

// A connected piece of a mesh, with its bounds.
export interface Island {
    faces: number[];
    lo: Vec3;
    hi: Vec3;
    count: number;
}

const AXES = [0, 1, 2] as const;
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (v: Vec3): Vec3 => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
};
export const point = (points: number[], i: number): Vec3 => [points[3 * i], points[3 * i + 1], points[3 * i + 2]];

// Cross product of two sides of a triangle: its normal, twice its area long.
export function areaNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
    const u = AXES.map((k) => b[k] - a[k]);
    const w = AXES.map((k) => c[k] - a[k]);
    return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
}

// Join corners that round to the same 5 micrometre step and drop the triangles that vanish.
function weld(corners: Float32Array): Mesh {
    const PER_METRE = 2e5;
    const seen = new Map<string, number>();
    const points: number[] = [];
    const joined: number[] = [];
    for (let i = 0; i < corners.length; i += 3) {
        const at = [corners[i], corners[i + 1], corners[i + 2]];
        const key = at.map((v) => Math.round(v * PER_METRE)).join();
        let id = seen.get(key);
        if (id === undefined) {
            id = points.length / 3;
            seen.set(key, id);
            points.push(...at);
        }
        joined.push(id);
    }
    const faces: number[] = [];
    for (let i = 0; i < joined.length; i += 3) {
        const [a, b, c] = [joined[i], joined[i + 1], joined[i + 2]];
        if (a !== b && b !== c && a !== c) faces.push(a, b, c);
    }
    return { points, faces };
}

function objCorners(text: string): Float32Array {
    const v: number[] = [];
    const corners: number[] = [];
    for (const line of text.split("\n")) {
        const [kind, ...rest] = line.trim().split(/\s+/);
        if (kind === "v") v.push(...rest.slice(0, 3).map(Number));
        if (kind !== "f") continue;
        const ids = rest.map((r) => Number.parseInt(r) - 1);
        for (let i = 1; i + 1 < ids.length; i++) for (const id of [ids[0], ids[i], ids[i + 1]]) corners.push(...point(v, id));
    }
    return Float32Array.from(corners);
}

function stlCorners(bytes: Buffer): Float32Array {
    const count = bytes.readUInt32LE(80);
    const corners = new Float32Array(count * 9);
    for (let i = 0; i < count; i++) for (let k = 0; k < 9; k++) corners[i * 9 + k] = bytes.readFloatLE(84 + i * 50 + 12 + k * 4);
    return corners;
}

export async function readMesh(path: string): Promise<Mesh> {
    const bytes = Buffer.from(await Bun.file(path).arrayBuffer());
    return weld(/\.obj$/i.test(path) ? objCorners(bytes.toString()) : stlCorners(bytes));
}

// The connected pieces of a mesh, largest first. The makers' files hold many
// bodies each, and the rules tell them apart by this order.
export function islands({ points, faces }: Mesh): Island[] {
    const parent = Array.from({ length: points.length / 3 }, (_, i) => i);
    const root = (i: number) => {
        let r = i;
        while (parent[r] !== r) {
            parent[r] = parent[parent[r]];
            r = parent[r];
        }
        return r;
    };
    for (let i = 0; i < faces.length; i += 3) {
        const a = root(faces[i]);
        parent[root(faces[i + 1])] = a;
        parent[root(faces[i + 2])] = a;
    }
    const groups = new Map<number, number[]>();
    for (let i = 0; i < faces.length; i += 3) {
        const r = root(faces[i]);
        const group = groups.get(r) ?? [];
        group.push(faces[i], faces[i + 1], faces[i + 2]);
        groups.set(r, group);
    }
    return [...groups.values()]
        .map((own) => {
            const lo: Vec3 = [Infinity, Infinity, Infinity];
            const hi: Vec3 = [-Infinity, -Infinity, -Infinity];
            for (const i of own)
                for (const k of AXES) {
                    lo[k] = Math.min(lo[k], points[3 * i + k]);
                    hi[k] = Math.max(hi[k], points[3 * i + k]);
                }
            return { faces: own, lo, hi, count: own.length / 3 };
        })
        .sort((a, b) => b.count - a.count);
}

// Directed edges with no twin: the rims of a mesh, as start -> end.
export function rims(faces: number[]): [number, number][] {
    const edges = new Set<string>();
    for (let i = 0; i < faces.length; i += 3) for (const k of AXES) edges.add(`${faces[i + k]}_${faces[i + ((k + 1) % 3)]}`);
    const open: [number, number][] = [];
    for (const e of edges) {
        const [a, b] = e.split("_").map(Number);
        if (!edges.has(`${b}_${a}`)) open.push([a, b]);
    }
    return open;
}
