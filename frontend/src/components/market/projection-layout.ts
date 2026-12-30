import type { MarketPoint, MarketSeries } from "../../../../src/market/types";
import { makeScale, type Scale } from "../../pages/trends/scale";

// Pure layout behind <ProjectionChart>: scales, solid and dashed segments,
// range bands, the divider after the last actual year and end labels that do
// not overlap.

export interface Box {
    width: number;
    height: number;
    pad: { l: number; r: number; t: number; b: number };
}

export interface PlacedPoint {
    p: MarketPoint;
    x: number;
    y: number;
}

export interface PlacedSeries {
    s: MarketSeries;
    pts: PlacedPoint[];
    segments: { d: string; dashed: boolean }[];
    // Filled range outline, when two or more neighbouring points have a range.
    bands: string[];
    // Ranges on points with no ranged neighbour, drawn as whiskers.
    whiskers: { x: number; y0: number; y1: number }[];
    end: { x: number; y: number; value: number };
}

export interface ProjectionLayout {
    series: PlacedSeries[];
    years: number[];
    x: (year: number) => number;
    y: Scale;
    yearTicks: number[];
    // The last year with a counted figure (or, failing that, an estimate);
    // null when every point is a projection.
    lastActual: number | null;
}

const LABEL_GAP = 15;
// End labels run to the right, so ends closer than a label's width collide.
const LABEL_WIDTH = 58;

export function lastActualYear(series: readonly MarketSeries[]): number | null {
    const points = series.flatMap((s) => s.points);
    for (const kind of ["actual", "estimate"] as const) {
        const years = points.filter((p) => p.kind === kind).map((p) => p.year);
        if (years.length) return Math.max(...years);
    }
    return null;
}

const hasRange = (p: MarketPoint): p is MarketPoint & { low: number; high: number } => p.low !== undefined && p.high !== undefined;

// Whole-year ticks, at most one per `minGap` pixels.
function wholeYearTicks(y0: number, y1: number, x: (y: number) => number, minGap = 44): number[] {
    const step = [1, 2, 5, 10, 20].find((s) => Math.abs(x(y0 + s) - x(y0)) >= minGap) ?? 20;
    const out: number[] = [];
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) out.push(y);
    return out;
}

function runs<T>(items: readonly T[], keep: (t: T) => boolean): T[][] {
    const out: T[][] = [];
    let run: T[] = [];
    for (const t of items) {
        if (keep(t)) run.push(t);
        else if (run.length) {
            out.push(run);
            run = [];
        }
    }
    if (run.length) out.push(run);
    return out;
}

export function layoutProjection(series: readonly MarketSeries[], box: Box, log = false, start = Number.POSITIVE_INFINITY): ProjectionLayout {
    const all = series.flatMap((s) => s.points);
    if (all.length === 0) throw new RangeError("a projection chart needs at least one point");
    const units = new Set(series.map((s) => s.unit));
    if (units.size > 1) throw new RangeError(`one axis, one unit: got ${[...units].join(", ")}`);
    const { width, height, pad } = box;
    const years = [...new Set(all.map((p) => p.year))].sort((a, b) => a - b);
    // An earlier start leaves the years without a figure visibly empty.
    const first = Math.min(start, years[0] as number);
    const last = years[years.length - 1] as number;
    // Half a year of air on both sides, so end dots clear the axis.
    const x = (year: number) => pad.l + ((year - first + 0.5) / (last - first + 1)) * (width - pad.l - pad.r);
    const values = all.flatMap((p) => [p.value, ...(hasRange(p) ? [p.low, p.high] : [])]);
    const y = makeScale(Math.min(...values), Math.max(...values), height - pad.b, pad.t, log);
    const f = (n: number) => n.toFixed(1);

    const placed = series.map((s): PlacedSeries => {
        const pts = [...s.points].sort((a, b) => a.year - b.year).map((p) => ({ p, x: x(p.year), y: y.at(p.value) }));
        const segments = pts.slice(1).map((b, i) => {
            const a = pts[i] as PlacedPoint;
            return { d: `M${f(a.x)},${f(a.y)}L${f(b.x)},${f(b.y)}`, dashed: b.p.kind === "projection" };
        });
        const ranged = runs(pts, (a) => hasRange(a.p));
        const edge = (r: PlacedPoint[], pick: "low" | "high") => r.map((a) => `${f(a.x)},${f(y.at(a.p[pick] as number))}`);
        const tail = pts[pts.length - 1] as PlacedPoint;
        return {
            s,
            pts,
            segments,
            bands: ranged.filter((r) => r.length > 1).map((r) => `M${[...edge(r, "high"), ...edge(r, "low").reverse()].join("L")}Z`),
            whiskers: ranged
                .filter((r) => r.length === 1)
                .flatMap((r) => r.map((a) => ({ x: a.x, y0: y.at(a.p.low as number), y1: y.at(a.p.high as number) }))),
            end: { x: tail.x, y: tail.y, value: tail.p.value },
        };
    });

    // Push end labels that share a column, or nearly do, apart in order.
    const columns: PlacedSeries[][] = [];
    for (const s of [...placed].sort((a, b) => a.end.x - b.end.x)) {
        const column = columns[columns.length - 1];
        const near = column?.[column.length - 1];
        if (column && near && s.end.x - near.end.x < LABEL_WIDTH) column.push(s);
        else columns.push([s]);
    }
    for (const column of columns) {
        column.sort((a, b) => a.end.y - b.end.y);
        for (let i = 1; i < column.length; i++) {
            const above = column[i - 1] as PlacedSeries;
            const here = column[i] as PlacedSeries;
            here.end.y = Math.max(here.end.y, above.end.y + LABEL_GAP);
        }
        const over = (column[column.length - 1] as PlacedSeries).end.y - (height - pad.b);
        if (over > 0) for (const s of column) s.end.y -= over;
    }

    return { series: placed, years, x, y, yearTicks: wholeYearTicks(first, last, x), lastActual: lastActualYear(series) };
}
