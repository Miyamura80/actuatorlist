import { Shape } from "three";
import type { ArcSegmentProps, BlockProps } from "../../../../src/supply-chain/scenes/spec";
import { type Piece, alternatingPoles, box, extrude } from "./geometry";

// Prismatic parts shared by /manufacturing vignettes and /bom explodes:
// sintered blocks, tanks and trucks (block) and arc magnet segments.

export function blockPart(p: BlockProps, chamfer: number): Piece[] {
    return [{ geometry: box(p.width, p.height, p.depth, chamfer) }];
}

// One annular sector centred on +X, extruded along Z.
function sectorShape(outer: number, inner: number, angle: number): Shape {
    const a = angle / 2;
    const s = new Shape();
    s.absarc(0, 0, outer, -a, a, false);
    s.absarc(0, 0, Math.max(inner, 0.001), a, -a, true);
    s.closePath();
    return s;
}

export function arcSegmentPart(p: ArcSegmentProps, chamfer: number): Piece[] {
    // A cable or a thin shell has no room for the usual bevel.
    const bevel = Math.min(chamfer, (p.outer - p.inner) * 0.3);
    const geometry = extrude(sectorShape(p.outer, p.inner, p.angle), p.length, bevel, 24);
    const count = Math.max(1, Math.round(p.count ?? 1));
    if (count === 1) return [{ geometry }];
    return alternatingPoles(geometry, count);
}
