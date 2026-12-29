import { CylinderGeometry, IcosahedronGeometry, Matrix4 } from "three";
import type {
    BallScrewProps,
    BearingProps,
    RollerScrewProps,
} from "../../../../src/supply-chain/scenes/spec";
import {
    type Piece,
    TAU,
    aroundZ,
    extrude,
    gearPoints,
    mergeAll,
    polygonShape,
    ringGeometry,
    rod,
    threadedRod,
} from "./geometry";

export function ballScrewPart(p: BallScrewProps, chamfer: number): Piece[] {
    const pieces: Piece[] = [{ geometry: threadedRod(p.diameter / 2, p.length, p.lead, 1, true) }];
    if (p.nutLength) {
        const outer = p.nutOuter ?? p.diameter * 0.95;
        const nut = ringGeometry(outer, p.diameter / 2 + 0.2, p.nutLength, chamfer);
        const flange = ringGeometry(outer * 1.45, outer, p.nutLength * 0.22, chamfer);
        flange.translate(0, 0, -p.nutLength * 0.39);
        pieces.push({ geometry: mergeAll([nut, flange]) });
    }
    return pieces;
}

// Planetary roller screw: a multi-start screw, N threaded rollers with spur
// teeth at both ends, and the nut. `piece` picks one so an explode can pull
// them apart.
export function rollerScrewPart(p: RollerScrewProps, chamfer: number): Piece[] {
    const piece = p.piece ?? "assembly";
    const rs = p.screwDiameter / 2;
    const rr = p.rollerDiameter / 2;
    const out: Piece[] = [];
    if (piece === "assembly" || piece === "screw") {
        out.push({ geometry: threadedRod(rs, p.length, p.lead, 5) });
    }
    if (piece === "assembly" || piece === "rollers") {
        const end = p.rollerLength * 0.1;
        const body = threadedRod(rr, p.rollerLength - 2 * end, p.lead / 5, 1, false, 20);
        const module = p.rollerDiameter / 12;
        const teeth = (z: number) => {
            const g = extrude(polygonShape(gearPoints(10, module)), end, chamfer, 2);
            g.translate(0, 0, z);
            return g;
        };
        const roller = mergeAll([body, teeth(-(p.rollerLength - end) / 2), teeth((p.rollerLength - end) / 2)]);
        const r = rs + rr;
        out.push({ geometry: roller, matrices: aroundZ(p.rollers, r), tone: "alt" });
    }
    if (piece === "assembly" || piece === "nut") {
        const outer = p.nutOuter ?? rs + p.rollerDiameter * 1.6;
        out.push({ geometry: ringGeometry(outer, rs + 2 * rr, p.rollerLength * 1.1, chamfer) });
    }
    return out;
}

function rollingElements(p: BearingProps, rm: number, d: number, chamfer: number) {
    const count = p.elements ?? Math.max(6, Math.floor((TAU * rm) / (d * 1.45)));
    if (p.kind === "deep-groove" || p.kind === "angular-contact") {
        return { geometry: new IcosahedronGeometry(d / 2, 2), matrices: aroundZ(count, rm) };
    }
    if (p.kind === "needle") {
        const n = Math.floor((TAU * rm) / (d * 0.62 * 1.3));
        return { geometry: rod(d * 0.31, p.width * 0.8, chamfer, 10), matrices: aroundZ(n, rm) };
    }
    // Crossed rollers: short cylinders, alternate ones turned 90 degrees.
    const roller = new CylinderGeometry(d / 2, d / 2, d * 0.9, 14);
    const matrices = aroundZ(count, rm).map((m, i) =>
        m.multiply(new Matrix4().makeRotationX(i % 2 ? Math.PI / 4 : -Math.PI / 4)),
    );
    return { geometry: roller, matrices };
}

export function bearingPart(p: BearingProps, chamfer: number): Piece[] {
    const span = p.outer - p.inner;
    const t = span * 0.26;
    const rm = (p.outer + p.inner) / 2;
    const d = Math.min(span - 2 * t + span * 0.1, p.width * 0.7);
    const outerW = p.kind === "angular-contact" ? p.width * 0.9 : p.width;
    const elements = rollingElements(p, rm, d, chamfer);
    return [
        { geometry: ringGeometry(p.outer, p.outer - t, outerW, chamfer) },
        { geometry: ringGeometry(p.inner + t, p.inner, p.width, chamfer) },
        { ...elements, tone: "alt" },
    ];
}
