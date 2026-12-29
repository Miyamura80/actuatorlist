import { Matrix4, Shape } from "three";
import type {
    BroachProps,
    FinishingStoneProps,
    GratingDiscProps,
    GrindingWheelProps,
    HobProps,
} from "../../../../src/supply-chain/scenes/spec";
import {
    type Piece,
    TAU,
    aroundZ,
    box,
    extrude,
    gearPoints,
    polygonShape,
    revolve,
    ringGeometry,
    rod,
} from "./geometry";

// Cutting and finishing tools drawn in the /manufacturing precision chain:
// thread-grinding wheel, gear hob, broach, superfinishing stone and a
// graduated encoder disc. Rotary tools are built about local Z.

export function grindingWheelPart(p: GrindingWheelProps, chamfer: number): Piece[] {
    const bore = p.bore ?? p.radius * 0.25;
    const ribs = Math.max(0, Math.round(p.ribs ?? 0));
    if (ribs === 0) return [{ geometry: ringGeometry(p.radius, bore, p.width, chamfer) }];
    // A thread-grinding wheel: the rim carries `ribs` V ridges, the thread
    // form dressed into it. Revolve the (r, z) outline of the ridged rim.
    const tip = p.width * 0.1;
    const pitch = p.width / ribs;
    const profile: [number, number][] = [[bore, -p.width / 2]];
    for (let i = 0; i < ribs; i++) {
        const z0 = -p.width / 2 + i * pitch;
        profile.push([p.radius, z0], [p.radius + tip, z0 + pitch / 2]);
    }
    profile.push([p.radius, p.width / 2], [bore, p.width / 2], [bore, -p.width / 2]);
    return [{ geometry: revolve(profile, chamfer, 72) }];
}

export function hobPart(p: HobProps, chamfer: number): Piece[] {
    const gashes = Math.max(3, Math.round(p.gashes));
    const body = p.radius * 0.82;
    const shank = rod(p.radius * 0.35, p.length * 1.3, chamfer, 24);
    // Gashed body: a gear-like section with `gashes` deep flutes.
    const section = extrude(polygonShape(gearPoints(gashes, (2 * body) / (gashes + 2))), p.length, chamfer, 4);
    // Cutting teeth: short blocks set on a single-start helix, one per
    // gash crossing, standing proud of the body.
    const tooth = box(p.radius * 0.3, p.radius * 0.18, p.lead * 0.45, chamfer);
    const turns = p.length / p.lead;
    const count = Math.max(gashes, Math.floor(turns * gashes));
    const matrices: Matrix4[] = [];
    for (let i = 0; i < count; i++) {
        const a = (i / gashes) * TAU;
        const z = -p.length / 2 + p.lead * 0.25 + (i / gashes) * p.lead;
        if (z > p.length / 2 - p.lead * 0.25) break;
        matrices.push(
            new Matrix4()
                .makeRotationZ(a)
                .multiply(new Matrix4().makeTranslation(p.radius, 0, z)),
        );
    }
    return [
        { geometry: shank },
        { geometry: section },
        { geometry: tooth, matrices, tone: "alt" },
    ];
}

export function broachPart(p: BroachProps, chamfer: number): Piece[] {
    const teeth = Math.max(1, Math.round(p.teeth));
    const pitch = p.length / (teeth + 2);
    const pieces: Piece[] = [{ geometry: rod(p.radius, p.length, chamfer, 32) }];
    const splines = Math.max(0, Math.round(p.splines ?? 0));
    for (let i = 0; i < teeth; i++) {
        const r = p.radius + (i + 1) * p.rise;
        const z = -p.length / 2 + (i + 1.5) * pitch;
        // Each ring is a toothed disc when the broach cuts splines.
        const g =
            splines > 0
                ? extrude(polygonShape(gearPoints(splines, (2 * r) / (splines + 2))), pitch * 0.4, chamfer, 2)
                : ringGeometry(r, 0, pitch * 0.4, chamfer);
        g.translate(0, 0, z);
        pieces.push({ geometry: g, tone: i === teeth - 1 ? "alt" : "body" });
    }
    return pieces;
}

export function finishingStonePart(p: FinishingStoneProps, chamfer: number): Piece[] {
    // The X-Y section: a rectangle whose bottom face is hollowed into an arc
    // of `radius`, centred below the stone, extruded through the depth.
    const w = p.width / 2;
    const h = p.height / 2;
    // The hollow rises by its sagitta; keep that under 80% of the height,
    // so a wide, shallow stone never has its arc cross the top face.
    const maxSag = p.height * 0.8;
    let r = Math.max(p.radius, w * 1.01);
    if (r - Math.sqrt(r * r - w * w) > maxSag) r = (w * w + maxSag * maxSag) / (2 * maxSag);
    const yc = -h - Math.sqrt(r * r - w * w);
    const a = Math.atan2(-h - yc, w);
    const s = new Shape();
    s.moveTo(-w, -h);
    s.lineTo(-w, h);
    s.lineTo(w, h);
    s.lineTo(w, -h);
    s.absarc(0, yc, r, a, Math.PI - a, false);
    s.closePath();
    return [{ geometry: extrude(s, p.depth, chamfer, 24) }];
}

// The marks on an encoder disc: a ring of ticks, and inside it dashes with gaps
// that stand in for the absolute code. They stand proud of both faces.
export function opticalScale(radius: number, thickness: number): Piece[] {
    const deep = thickness + 0.16;
    const ticks = 90;
    const tick = box(radius * 0.15, ((TAU * radius) / ticks) * 0.34, deep, 0);
    const dashes = 36;
    const dash = box(radius * 0.07, ((TAU * radius * 0.7) / dashes) * 0.8, deep, 0);
    return [
        { geometry: tick, matrices: aroundZ(ticks, radius * 0.87), tone: "alt" },
        { geometry: dash, matrices: aroundZ(dashes, radius * 0.7).filter((_, i) => (i * i) % 7 < 3), tone: "alt" },
    ];
}

export function gratingDiscPart(p: GratingDiscProps, chamfer: number): Piece[] {
    const t = p.thickness;
    const hub = p.hub ?? p.radius * 0.2;
    const glass: Piece[] = [
        { geometry: ringGeometry(p.radius, hub, t, chamfer) },
        { geometry: ringGeometry(hub * 1.3, hub, t * 2.2, chamfer), tone: "alt" },
    ];
    if (p.face === "blank") return glass;
    const scale = opticalScale(p.radius, t);
    return p.face === "scale" ? scale : [...glass, ...scale];
}
