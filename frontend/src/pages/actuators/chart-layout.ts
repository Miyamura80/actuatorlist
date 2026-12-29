import type { Actuator } from "../../types";
import { across, type Axis, beatenBy, bestLine, plottable, torque } from "./axes";

interface Point {
    x: number;
    y: number;
}
export interface Hero extends Point {
    a: Actuator;
    // Where the part really is; the photo sits beside it.
    at: Point;
}

export interface Dot extends Point {
    a: Actuator;
    // Where the part really is, shown on pointing at a dot that had to move.
    at: Point;
}

export interface ChartLayout {
    width: number;
    height: number;
    small: boolean;
    margin: { l: number; r: number; t: number; b: number };
    photo: number;
    dot: number;
    place: (a: Actuator) => Point;
    ticks: { x: { v: number; at: number }[]; y: { v: number; at: number }[] };
    // The staircase through the line's parts, and everything it covers.
    line: string;
    area: string;
    heroes: Hero[];
    // Nudged apart where parts share a spot, so each can be pointed at.
    dots: Dot[];
    // The part on the line that beats this one and sits closest to it.
    rival: (a: Actuator) => Actuator | null;
}

// 1, 3, 10, 30... between two figures.
function logTicks(lo: number, hi: number): number[] {
    const out: number[] = [];
    for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
        for (const m of [1, 3]) {
            const v = Number((m * 10 ** e).toPrecision(1));
            if (v >= lo && v <= hi) out.push(v);
        }
    return out;
}

// Points every few pixels along the staircase, for keeping photos off it.
function walk(steps: Point[]): Point[] {
    return steps.flatMap((p, i) => {
        const next = steps[i + 1];
        if (!next) return [p];
        const n = Math.ceil(Math.hypot(next.x - p.x, next.y - p.y) / 14) || 1;
        return Array.from({ length: n }, (_, j) => ({
            x: p.x + ((next.x - p.x) * j) / n,
            y: p.y + ((next.y - p.y) * j) / n,
        }));
    });
}

// Quarter-dot steps around a spot, nearest first.
const STEPS = Array.from({ length: 441 }, (_, i) => ({ i: (i % 21) - 10, j: Math.floor(i / 21) - 10 })).sort(
    (a, b) => Math.hypot(a.i, a.j) - Math.hypot(b.i, b.j),
);

// Each part at its spot, or as near as it fits with the middle of every dot in
// view. A part the line covers stays covered, so none looks unbeaten.
function spread(line: Actuator[], rest: Actuator[], place: (a: Actuator) => Point, size: number, side: 1 | -1): Dot[] {
    const out: Dot[] = line.map((a) => ({ a, at: place(a), ...place(a) }));
    const covered = (p: Point) => line.map(place).some((l) => l.y <= p.y && side * (l.x - p.x) >= 0);
    // The browser rounds to whole pixels, hence the spare one and a half.
    const apart = size / 2 + 1.5;
    // The ones nearest the line have the least room, so they choose first.
    const toLine = (p: Point) => Math.min(...line.map(place).map((l) => Math.hypot(l.x - p.x, l.y - p.y)));
    for (const { a, at } of rest.map((a) => ({ a, at: place(a) })).sort((p, q) => toLine(p.at) - toLine(q.at))) {
        const beaten = covered(at);
        const spots = STEPS.map(({ i, j }) => ({ x: at.x + (i * size) / 4, y: at.y + (j * size) / 4 }));
        const free = spots.find(
            (p) => (!beaten || covered(p)) && out.every((o) => Math.max(Math.abs(o.x - p.x), Math.abs(o.y - p.y)) >= apart),
        );
        out.push({ a, at, ...(free ?? at) });
    }
    return out;
}

const ROUNDS = 500;
// The last rounds only separate photos and keep them on the canvas.
const LINE_ROUNDS = 440;

// Push overlapping photos apart, on the empty side of the line.
function settle(heroes: Hero[], path: Point[], side: 1 | -1, box: { w: number; h: number; below: number }, l: Omit<ChartLayout, "heroes" | "dots" | "line" | "area" | "rival" | "ticks" | "place">) {
    const half = l.photo / 2;
    const between = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    for (let round = 0; round < ROUNDS; round++) {
        heroes.forEach((a, i) => {
            for (const b of heroes.slice(i + 1)) {
                const ox = box.w - Math.abs(b.x - a.x);
                const oy = box.h - Math.abs(b.y - a.y);
                if (ox <= 0 || oy <= 0) continue;
                const axis = ox < oy ? "x" : "y";
                const d = ((b[axis] < a[axis] ? -1 : 1) * Math.min(ox, oy)) / 2;
                a[axis] -= d;
                b[axis] += d;
            }
        });
        for (const o of heroes) {
            if (round < LINE_ROUNDS)
                for (const p of path)
                    if (Math.abs(p.x - o.x) < half + 12 && p.y - o.y < half + box.below && o.y - p.y < half + 8) {
                        o.x += side * 1.6;
                        o.y -= 1.6;
                    }
            o.x = between(o.x, l.margin.l + half + 4, l.width - half - 8);
            o.y = between(o.y, half + 24, l.height - l.margin.b - half - 26);
        }
    }
}

// Everything the chart draws, in pixels. `scope` sets the scale, so filtering
// never moves a part; `shown` and `line` are what is left after filtering.
export function layoutChart(scope: Actuator[], shown: Actuator[], line: Actuator[], axis: Axis, width: number): ChartLayout {
    const small = width < 700;
    const height = small ? 520 : 600;
    const photo = small ? 38 : 60;
    const margin = { l: small ? 50 : 60, r: small ? 20 : 40, t: 30, b: 44 };
    // Room for photos on the side of the chart the line leaves empty.
    const higher = axis.column.higherIsBetter;
    const roomy = small ? 2.2 : 2.4;
    const pad = higher ? { lo: 1.3, hi: roomy } : { lo: roomy, hi: 1.3 };

    const all = plottable(scope, axis);
    const xs = all.map((a) => across(axis, a));
    const ys = all.map(torque);
    const x0 = Math.min(...xs) / pad.lo;
    const x1 = Math.max(...xs) * pad.hi;
    const y0 = Math.min(...ys) / (small ? 2 : 1.7);
    const y1 = Math.max(...ys) * (small ? 9 : 7);
    const ratio = (v: number, lo: number, hi: number) => Math.log(v / lo) / Math.log(hi / lo);
    const X = (v: number) => margin.l + ratio(v, x0, x1) * (width - margin.l - margin.r);
    const Y = (v: number) => height - margin.b - ratio(v, y0, y1) * (height - margin.t - margin.b);
    const place = (a: Actuator) => ({ x: X(across(axis, a)), y: Y(torque(a)) });

    // Each part holds the line until a stronger one takes over.
    const steps = line.map(place).flatMap((p, i, pts) => {
        const prev = pts[i - 1];
        if (!prev) return [p];
        return [higher ? { x: prev.x, y: p.y } : { x: p.x, y: prev.y }, p];
    });
    const path = steps.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
    const base = height - margin.b;
    const close = higher
        ? `V${base}H${margin.l}V${steps[0]?.y}Z`
        : `H${width - margin.r}V${base}H${steps[0]?.x}Z`;

    const side = higher ? 1 : -1;
    const lift = photo * 0.72;
    // Spread over the whole catalog, so filtering never moves a dot. The
    // catalog's own line goes first and keeps its exact spots.
    const first = bestLine(scope, axis);
    const spots = spread(first, all.filter((a) => !first.includes(a)), place, small ? 9 : 13, side);
    const onLine = new Set(line);
    const left = new Set(shown);
    // Unranked parts can sit above the line, where the photos go.
    const loose = spots.filter(({ a }) => left.has(a) && !onLine.has(a) && !beatenBy(a, line, axis).length);
    const heroes = line.map((a) => {
        const at = place(a);
        return { a, at, x: at.x + side * lift, y: at.y - lift * 0.8 };
    });
    const frame = { width, height, small, margin, photo, dot: small ? 9 : 13 };
    // Names sit under the photos on wide screens, so those boxes are taller.
    settle(heroes, [...walk(steps), ...loose], side, small ? { w: photo + 6, h: photo + 6, below: 8 } : { w: photo + 28, h: photo + 24, below: 26 }, frame);

    const gap = (a: Actuator, b: Actuator) => Math.hypot(place(a).x - place(b).x, place(a).y - place(b).y);
    return {
        ...frame,
        place,
        ticks: {
            x: logTicks(x0, x1).map((v) => ({ v, at: X(v) })),
            y: logTicks(y0, y1).map((v) => ({ v, at: Y(v) })),
        },
        line: path,
        area: line.length ? path + close : "",
        heroes,
        dots: spots.filter(({ a }) => left.has(a) && !onLine.has(a)),
        rival: (a) => beatenBy(a, line, axis).sort((p, q) => gap(p, a) - gap(q, a))[0] ?? null,
    };
}
