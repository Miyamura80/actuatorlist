import { ShapeUtils, Vector2 } from "three";
import { type Mesh, type Vec3, areaNormal, dot, islands, point, rims, unit } from "./mesh";

// Takes lettering, logos and lenses off the makers' bodies.

// Normals for the vertices of a patch, by position, so it shades like the
// skin around it.
export type PatchNormals = Map<string, Vec3>;
export const positionKey = (p: Vec3) => p.join();

const triangulate = (outline: Vector2[]) => ShapeUtils.triangulateShape(outline, []).flat();

export interface Lettering {
    // The box that holds the lettering.
    lo: Vec3;
    hi: Vec3;
    // The way its panel faces: along y, to one side or the other.
    side: 1 | -1;
    // Faces turned further from the panel than this cosine are pocket walls.
    wall: number;
}

// Fill lettering recessed into a panel: drop the pocket walls and what they
// enclosed, then close the holes left in the skin.
export function fillLettering({ points, faces }: Mesh, { lo, hi, side, wall }: Lettering, normals: PatchNormals): number[] {
    const inside = (p: Vec3) => p.every((v, k) => v >= lo[k] && v <= hi[k]);
    const corners = (i: number) => [faces[i], faces[i + 1], faces[i + 2]].map((v) => point(points, v)) as [Vec3, Vec3, Vec3];

    // Faces in the box, and the panel's mean direction.
    const boxed: Map<number, { normal: Vec3; area: number; z: number }> = new Map();
    const mean: Vec3 = [0, 0, 0];
    for (let i = 0; i < faces.length; i += 3) {
        const c = corners(i);
        if (!c.every(inside)) continue;
        const n = areaNormal(...c);
        const area = Math.hypot(...n) || 1;
        const normal = unit(n);
        boxed.set(i, { normal, area, z: (c[0][2] + c[1][2] + c[2][2]) / 3 });
        if (normal[1] * side > 0.3) for (const k of [0, 1, 2]) mean[k] += normal[k] * area;
    }
    const facing = unit(mean);

    // The panel curves with height, so its direction is taken every 2 mm.
    const bands = new Map<number, Vec3>();
    const panelAt = (z: number): Vec3 => {
        const band = Math.round(z * 500);
        const known = bands.get(band);
        if (known) return known;
        const sum: Vec3 = [facing[0] * 1e-7, facing[1] * 1e-7, facing[2] * 1e-7];
        for (const f of boxed.values())
            if (Math.abs(f.z - band / 500) < 0.004 && dot(f.normal, facing) > 0.6) for (const k of [0, 1, 2]) sum[k] += f.normal[k] * f.area;
        const direction = unit(sum);
        bands.set(band, direction);
        return direction;
    };

    const kept: number[] = [];
    for (let i = 0; i < faces.length; i += 3) {
        const f = boxed.get(i);
        if (!f || dot(f.normal, panelAt(f.z)) >= wall) kept.push(faces[i], faces[i + 1], faces[i + 2]);
    }
    // Without their walls the pocket floors are loose islands.
    const skin = islands({ points, faces: kept })
        .filter((c) => c.count > 400 || !inside(c.lo) || !inside(c.hi))
        .flatMap((c) => c.faces);

    // Walk each hole against its rim, so the patch winds like the skin.
    const next = new Map<number, number>();
    for (const [a, b] of rims(skin)) if (inside(point(points, a))) next.set(b, a);
    const patch: number[] = [];
    while (next.size) {
        const ends = new Set(next.values());
        const start = [...next.keys()].find((k) => !ends.has(k)) ?? (next.keys().next().value as number);
        const loop: number[] = [];
        let at = start;
        while (next.has(at)) {
            loop.push(at);
            const to = next.get(at) as number;
            next.delete(at);
            at = to;
        }
        if (at !== start) loop.push(at);
        const [p, q] = [point(points, at), point(points, start)];
        const gap = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        if (loop.length < 3 || (at !== start && gap > 0.012)) continue;
        const cut = triangulate(loop.map((v) => new Vector2(points[3 * v], points[3 * v + 2])));
        for (let i = 0; i < cut.length; i += 3) {
            const face = [loop[cut[i]], loop[cut[i + 1]], loop[cut[i + 2]]];
            const n = areaNormal(point(points, face[0]), point(points, face[1]), point(points, face[2]));
            patch.push(...(dot(n, facing) < 0 ? face.reverse() : face));
        }
    }

    // Shade the patch like the skin at its edge.
    const edge = new Set(patch);
    const sums = new Map<number, Vec3>();
    for (let i = 0; i < skin.length; i += 3) {
        const face = [skin[i], skin[i + 1], skin[i + 2]];
        if (!face.some((v) => edge.has(v))) continue;
        const [a, b, c] = face.map((v) => point(points, v));
        const n = areaNormal(a, b, c);
        if (dot(n, panelAt((a[2] + b[2] + c[2]) / 3)) / (Math.hypot(...n) || 1) < wall) continue;
        for (const v of face) {
            if (!edge.has(v)) continue;
            const sum = sums.get(v) ?? [0, 0, 0];
            for (const k of [0, 1, 2]) sum[k] += n[k];
            sums.set(v, sum);
        }
    }
    for (const v of edge) normals.set(positionKey(point(points, v)), unit(sums.get(v) ?? panelAt(points[3 * v + 2])));
    return [...skin, ...patch];
}

// Only the outline of a flat part, filled: a plain pane with nothing on it.
export function plainPane(points: number[], faces: number[]): number[] {
    const next = new Map(rims(faces));
    let outline: number[] = [];
    let tallest = 0;
    while (next.size) {
        const loop: number[] = [];
        let at = next.keys().next().value as number;
        while (next.has(at)) {
            loop.push(at);
            const to = next.get(at) as number;
            next.delete(at);
            at = to;
        }
        const z = loop.map((v) => points[3 * v + 2]);
        const height = Math.max(...z) - Math.min(...z);
        if (height > tallest) {
            tallest = height;
            outline = loop;
        }
    }
    const flat = outline.map((v) => new Vector2(points[3 * v + 1], points[3 * v + 2]));
    const cut = triangulate(flat);
    const pane: number[] = [];
    for (let i = 0; i < cut.length; i += 3) {
        const face = [cut[i], cut[i + 1], cut[i + 2]];
        const [a, b, c] = face.map((k) => flat[k]);
        if (b.clone().sub(a).cross(c.clone().sub(a)) < 0) face.reverse();
        pane.push(...face.map((k) => outline[k]));
    }
    return pane;
}
