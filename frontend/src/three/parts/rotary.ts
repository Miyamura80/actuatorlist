import { type BufferGeometry, CatmullRomCurve3, CylinderGeometry, Shape, TubeGeometry, Vector2, Vector3 } from "three";
import type {
    BoltProps,
    CylinderProps,
    HousingProps,
    LaminationStackProps,
    MagnetRingProps,
    RingProps,
    WindingCoilsProps,
} from "../../../../src/supply-chain/scenes/spec";
import {
    type Piece,
    TAU,
    alternatingPoles,
    aroundZ,
    box,
    circlePath,
    extrude,
    mergeAll,
    polar,
    polygonPath,
    polygonShape,
    revolve,
    ringGeometry,
    ringShape,
    rod,
    threadedRod,
} from "./geometry";

export function cylinderPart(p: CylinderProps, chamfer: number): Piece[] {
    if (p.flange) return flangePart(p, chamfer);
    const geometry = p.bore ? ringGeometry(p.radius, p.bore, p.length, chamfer) : rod(p.radius, p.length, chamfer, 64);
    return [{ geometry }];
}

// The bolted face of a drive: a turned disc with a raised rim, six pockets
// holding cap screws, and dowel holes between them.
function flangePart(p: CylinderProps, chamfer: number): Piece[] {
    const { radius: r, length } = p;
    const bore = p.bore ?? r * 0.2;
    const plate = length * 0.45;
    const lip = length * 0.12;
    const at = (bore + r * 0.88) / 2 + r * 0.06;
    const pocket = Math.min(r * 0.15, (r * 0.86 - bore) * 0.3);
    const face = new Shape();
    face.absarc(0, 0, r, 0, TAU, false);
    face.holes.push(circlePath(bore));
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const hole = (radius: number, turn: number) => polygonPath(Array.from({ length: 28 }, (_, k) => polar(at, a + turn).add(polar(radius, (k / 28) * TAU))));
        face.holes.push(hole(pocket, 0), hole(pocket * 0.32, TAU / 12));
    }
    const front = extrude(face, plate, r * 0.012, 64);
    front.translate(0, 0, length / 2 - lip - plate / 2);
    const back = ringGeometry(r, bore, length - lip - plate, chamfer);
    back.translate(0, 0, -length / 2 + (length - lip - plate) / 2);
    const rim = ringGeometry(r, r * 0.88, lip, chamfer);
    rim.translate(0, 0, length / 2 - lip / 2);
    const hub = ringGeometry(bore * 1.5, bore, lip, chamfer);
    hub.translate(0, 0, length / 2 - lip / 2);
    const d = pocket * 1.05;
    return [
        { geometry: mergeAll([front, back, rim, hub]) },
        // Heads flush with the face; the shanks are buried, so barely drawn.
        { geometry: socketScrew(d, d * 0.05, 0), matrices: aroundZ(6, at, length / 2 - lip - d * 0.75), tone: "alt" },
    ];
}

export function ringPart(p: RingProps, chamfer: number): Piece[] {
    return [{ geometry: ringGeometry(p.outer, p.inner, p.length, chamfer) }];
}

function housingProfile(p: HousingProps): [number, number][] {
    const h = p.length / 2;
    const ri = p.outer - p.wall;
    if (p.profile === "cup") {
        const bore = p.bore ?? 0;
        return [
            [bore, -h],
            [p.outer, -h],
            [p.outer, h],
            [ri, h],
            [ri, -h + p.wall],
            [bore, -h + p.wall],
            [bore, -h],
        ];
    }
    if (p.profile === "flange") {
        const fr = p.outer * 1.22;
        const ft = p.wall * 1.6;
        return [
            [ri, -h],
            [fr, -h],
            [fr, -h + ft],
            [p.outer, -h + ft],
            [p.outer, h],
            [ri, h],
            [ri, -h],
        ];
    }
    return [
        [ri, -h],
        [p.outer, -h],
        [p.outer, h],
        [ri, h],
        [ri, -h],
    ];
}

export function housingPart(p: HousingProps, chamfer: number): Piece[] {
    const pieces: Piece[] = [{ geometry: revolve(housingProfile(p), chamfer, 96) }];
    if (p.ribs) {
        // A cast case has a few slim ribs running most of its length.
        const depth = p.wall * 0.4;
        const rib = box(depth * 2, p.wall * 1.5, p.length * 0.86, chamfer);
        pieces.push({ geometry: rib, matrices: aroundZ(Math.max(6, Math.round(p.ribs / 3)), p.outer) });
    }
    const bolts = p.bolts ?? 0;
    if (bolts > 0) {
        const d = Math.min(p.wall * 0.42, 2.4);
        const at = aroundZ(bolts, p.outer - p.wall / 2, p.length / 2, undefined, Math.PI / bolts);
        pieces.push({ geometry: socketScrew(d, d * 2.4, chamfer), matrices: at, tone: "alt" });
    }
    return pieces;
}

// A cap screw with a hex socket, head up, its seat at z = 0.
function socketScrew(diameter: number, length: number, chamfer: number, thread = 0): BufferGeometry {
    const r = diameter * 0.82;
    const h = diameter * 0.75;
    const head = ringShape(r, 0);
    head.holes.push(polygonPath(Array.from({ length: 6 }, (_, i) => polar(r * 0.52, (i / 6) * TAU))));
    const cap = extrude(head, h, diameter * 0.09, 32);
    cap.translate(0, 0, h / 2);
    const floor = new CylinderGeometry(r * 0.6, r * 0.6, h * 0.35, 6);
    floor.rotateX(Math.PI / 2);
    floor.translate(0, 0, h * 0.2);
    const shank = thread > 0 ? threadedRod(diameter / 2, length, thread, 1, false, 24) : rod(diameter / 2, length, chamfer, 24);
    shank.translate(0, 0, -length / 2);
    return mergeAll([cap, floor, shank]);
}

export function boltPart(p: BoltProps, chamfer: number): Piece[] {
    const h = p.diameter * 0.75;
    const geometry = socketScrew(p.diameter, p.length - h, chamfer, p.diameter * 0.2);
    geometry.translate(0, 0, p.length / 2 - h);
    const n = p.count ?? 1;
    const matrices = n > 1 || p.circle ? aroundZ(n, p.circle ?? 0, 0, undefined, Math.PI / n) : undefined;
    return [{ geometry, matrices }];
}

// Outline of a slotted lamination: teeth radiate from a yoke circle `yoke`
// to tip radius `tip` (tip < yoke for an inner-teeth stator).
function toothedOutline(slots: number, yoke: number, tip: number): Vector2[] {
    const pitch = TAU / slots;
    const shoe = tip + (yoke - tip) * 0.16;
    const body = Math.min(tip, yoke) * pitch * 0.42;
    const half = (r: number) => body / 2 / Math.max(r, 0.001);
    const tipHalf = pitch * 0.4;
    const pts: Vector2[] = [];
    for (let i = 0; i < slots; i++) {
        const a = i * pitch;
        pts.push(
            polar(yoke, a - pitch / 2),
            polar(yoke, a - half(yoke)),
            polar(shoe, a - half(shoe)),
            polar(shoe, a - tipHalf),
            polar(tip, a - tipHalf),
            polar(tip, a + tipHalf),
            polar(shoe, a + tipHalf),
            polar(shoe, a + half(shoe)),
            polar(yoke, a + half(yoke)),
        );
    }
    return pts;
}

export function laminationPart(p: LaminationStackProps, chamfer: number): Piece[] {
    const span = p.outer - p.inner;
    let shape: Shape;
    if (p.teeth === "outer") {
        shape = polygonShape(toothedOutline(p.slots, p.inner + span * 0.3, p.outer), [circlePath(p.inner)]);
    } else {
        shape = ringShape(p.outer, 0);
        shape.holes.push(polygonPath(toothedOutline(p.slots, p.outer - span * 0.3, p.inner)));
    }
    return [{ geometry: extrude(shape, p.length, chamfer) }];
}

// A coil wound turn by turn from round enamelled wire around `frame`, over a
// plain core that fills the gaps between turns.
function woundCoil(frame: Shape, l: number, w: number, height: number, wire: number): BufferGeometry {
    const turns = Math.max(4, Math.min(11, Math.round(height / (wire * 0.62))));
    const t = height / turns;
    const core = extrude(frame, height * 0.96, t * 0.3, 4);
    core.scale(1 - (t * 0.8) / l, 1 - (t * 0.8) / w, 1);
    const x = l - t / 2;
    const y = w - t / 2;
    const c = Math.min(x, y) * 0.45;
    const corner = (cx: number, cy: number, from: number) =>
        [0, 0.25, 0.5, 0.75, 1].map((k) => new Vector3(cx + c * Math.cos(from + (k * Math.PI) / 2), cy + c * Math.sin(from + (k * Math.PI) / 2), 0));
    const path = new CatmullRomCurve3(
        [
            ...corner(x - c, y - c, 0),
            ...corner(-x + c, y - c, Math.PI / 2),
            ...corner(-x + c, -y + c, Math.PI),
            ...corner(x - c, -y + c, Math.PI * 1.5),
        ],
        true,
    );
    const turn = new TubeGeometry(path, 40, t * 0.52, 7, true);
    const loops = Array.from({ length: turns }, (_, i) => turn.clone().translate(0, 0, (i + 0.5) * t - height / 2));
    const all = mergeAll([core, ...loops]);
    for (const g of [turn, ...loops]) g.dispose();
    return all;
}

// One concentrated coil per tooth, a rectangular frame around the tooth body.
export function windingPart(p: WindingCoilsProps): Piece[] {
    const span = p.outer - p.inner;
    const outward = (p.teeth ?? "inner") === "outer";
    const yoke = outward ? p.inner + span * 0.3 : p.outer - span * 0.3;
    const tip = outward ? p.outer : p.inner;
    const pitch = TAU / p.slots;
    const body = Math.min(yoke, tip) * pitch * 0.42;
    const wire = Math.min(pitch * Math.min(yoke, tip) * 0.26, span * 0.2);
    const radial = Math.abs(yoke - tip) * 0.62;
    const w = body / 2 + wire;
    const l = p.length / 2 + wire;
    const frame = new Shape([
        new Vector2(-l, -w),
        new Vector2(l, -w),
        new Vector2(l, w),
        new Vector2(-l, w),
    ]);
    frame.holes.push(
        polygonPath([
            new Vector2(-p.length / 2, -body / 2),
            new Vector2(p.length / 2, -body / 2),
            new Vector2(p.length / 2, body / 2),
            new Vector2(-p.length / 2, body / 2),
        ]),
    );
    // Frame lies in (axial, tangential); extrude it radially along +X.
    const coil = woundCoil(frame, l, w, radial, wire);
    coil.rotateY(Math.PI / 2);
    const shoe = tip + (yoke - tip) * 0.16;
    const r0 = (yoke + shoe) / 2;
    return [{ geometry: coil, matrices: aroundZ(p.slots, r0), tone: "alt" }];
}

// Arc-segment magnets on a back-iron ring; alternate poles alternate tone.
export function magnetRingPart(p: MagnetRingProps, chamfer: number): Piece[] {
    const back = p.backIron ?? 0;
    const outerSide = (p.backIronSide ?? "outer") === "outer";
    const mOuter = outerSide ? p.outer - back : p.outer;
    const mInner = outerSide ? p.inner : p.inner + back;
    const half = ((TAU / p.poles) * 0.86) / 2;
    const seg = new Shape();
    seg.absarc(0, 0, mOuter, -half, half, false);
    seg.absarc(0, 0, mInner, half, -half, true);
    const geometry = extrude(seg, p.length * 0.96, chamfer, 6);
    const pieces = alternatingPoles(geometry, p.poles);
    if (back > 0) {
        const ring = outerSide
            ? ringGeometry(p.outer, p.outer - back, p.length, chamfer)
            : ringGeometry(p.inner + back, p.inner, p.length, chamfer);
        pieces.push({ geometry: ring });
    }
    return pieces;
}
