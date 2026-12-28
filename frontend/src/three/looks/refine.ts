import type { BufferGeometry } from "three";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { partExtent } from "../../../../src/supply-chain/scenes/motion";
import type { PartShape } from "../../../../src/supply-chain/scenes/spec";
import { buildPart, type Piece } from "../parts";
import { withBevel } from "../parts/geometry";

// Twice-signed volume; negative means the faces wind inwards (some revolved
// profiles are authored that way), which would turn a cutaway inside out.
function signedVolume(g: BufferGeometry): number {
    const p = g.getAttribute("position").array;
    const n = p.length;
    let v = 0;
    for (let i = 0; i < n; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(i, i + 9) as unknown as number[];
        v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    return v;
}

function flip(g: BufferGeometry): void {
    const pos = g.getAttribute("position");
    const nor = g.getAttribute("normal");
    for (let i = 0; i < pos.count; i += 3) {
        for (const attr of [pos, nor]) {
            const x = attr.getX(i + 1);
            const y = attr.getY(i + 1);
            const z = attr.getZ(i + 1);
            attr.setXYZ(i + 1, attr.getX(i + 2), attr.getY(i + 2), attr.getZ(i + 2));
            attr.setXYZ(i + 2, x, y, z);
        }
    }
    for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
}

const CREASE = 0.6;

// Smooth across facets, crisp at real edges, wound outwards.
function refine(source: BufferGeometry): BufferGeometry {
    const flat = source.index ? source.toNonIndexed() : source;
    const g = toCreasedNormals(flat, CREASE);
    if (signedVolume(g) < 0) flip(g);
    return g;
}

// Position-only copy with shared vertices, for the ink outline: averaged
// normals push the hull out without splitting at corners.
export function outlineHull(source: BufferGeometry): BufferGeometry {
    const g = source.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position") g.deleteAttribute(name);
    const merged = mergeVertices(g, 1e-3);
    merged.computeVertexNormals();
    return merged;
}

const cache = new Map<string, Piece[]>();

// The pieces of a part, refined for the looks. Geometry is shared between
// scenes and kept for the page's life: the gallery flips between looks often
// and a gear train costs more to rebuild than to hold.
export function refinedPart(shape: PartShape, detailed: boolean): Piece[] {
    const key = `${detailed}${shape.component}${JSON.stringify(shape.props)}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const props = shape.props as { module?: number };
    const r = partExtent(shape).r;
    const chamfer = detailed ? Math.min(r * 0.016, (props.module ?? 99) * 0.14, 1.2) : 0;
    const done = new Map<BufferGeometry, BufferGeometry>();
    const pieces = withBevel(chamfer, () => buildPart(shape)).map((p) => {
        // Wire is already smooth, and has too many faces to re-crease.
        if (p.tone === "lines" || shape.component === "coil") return p;
        const geometry = done.get(p.geometry) ?? refine(p.geometry);
        done.set(p.geometry, geometry);
        return { ...p, geometry };
    });
    cache.set(key, pieces);
    return pieces;
}
