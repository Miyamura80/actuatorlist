import type { KeyboardEvent, ReactNode } from "react";
import { type BenchmarkRun, type ThermalPoint, measuredPeak } from "../../../../src/benchmarks";
import { heldFor } from "../../../../src/benchmarks/heat";
import { Axes, type Frame, ticks } from "./axes";

// Torque against the time it was held before the thermal limit (log). Points
// held without reaching the limit are open and sit on the right edge, off the
// time scale. Used small on /benchmarks and large on /heat-curves.

export interface Series {
    label: string;
    run: BenchmarkRun;
}

export interface ThermalSeries extends Series {
    stroke: string;
    dash: string;
    // Pattern of the last stretch, from the time scale to the open point.
    heldDash?: string;
}

// % of the highest torque in the run, or N·m on a log scale.
export type TorqueUnit = "pct" | "nm";

export interface PlotPoint extends ThermalPoint {
    x: number;
    y: number;
    pct: number;
}

interface PlotSeries extends ThermalSeries {
    points: PlotPoint[];
}

export interface ThermalLayout {
    frame: Frame;
    unit: TorqueUnit;
    series: PlotSeries[];
    x: (t: number) => number;
    y: (v: number) => number;
    xTicks: number[];
    yTicks: number[];
    // Where the open points sit.
    end: number;
}

const T_MIN = 1;
const T_HOUR = 3600;
// The log axis stops short of the right edge, which holds the open points.
const CONT_GAP = 44;
// Axis end: one hour, or a power of ten hours that holds the longest time.
const timeMax = (ts: number[]) => T_HOUR * 10 ** Math.max(0, Math.ceil(Math.log10(Math.max(...ts, T_HOUR) / T_HOUR)));
const timeText = (t: number) => (t >= T_HOUR ? `${t / T_HOUR} h` : t >= 60 ? `${t / 60} min` : `${t} s`);

// Log torque scale with 1, 2, 5 ticks, trimmed close to the data.
function logTorque(torques: number[]) {
    const lo = Math.min(...torques) * 0.85;
    const hi = Math.max(...torques) * 1.12;
    const steps = [0.1, 1, 10, 100, 1000].flatMap((d) => [d, 2 * d, 5 * d]);
    return { at: (v: number) => Math.log(v / lo) / Math.log(hi / lo), ticks: steps.filter((t) => t >= lo && t <= hi) };
}

export function thermalLayout(series: ThermalSeries[], { unit, ...frame }: Frame & { unit: TorqueUnit }): ThermalLayout {
    const { w, h, pad } = frame;
    const all = series.flatMap((s) => s.run.thermal ?? []);
    const ih = h - pad.t - pad.b;
    const nm = logTorque(all.map((p) => p.torqueNm));
    const y = (v: number) => pad.t + ih * (1 - (unit === "pct" ? v / 100 : nm.at(v)));
    const tMax = timeMax(all.flatMap((p) => (p.tToLimitS === null ? [] : [p.tToLimitS])));
    const span = w - pad.l - pad.r - CONT_GAP;
    const x = (t: number) => pad.l + (Math.log10(Math.min(Math.max(t, T_MIN), tMax)) / Math.log10(tMax)) * span;
    const end = w - pad.r - 10;
    return {
        frame,
        unit,
        x,
        y,
        end,
        xTicks: [1, 10, 60, 600, 3600, ...(tMax > T_HOUR ? [tMax] : [])],
        yTicks: unit === "pct" ? ticks(100) : nm.ticks,
        series: series.map((s) => {
            const peak = measuredPeak(s.run) ?? 1;
            return {
                ...s,
                points: (s.run.thermal ?? []).map((p) => {
                    const pct = (p.torqueNm / peak) * 100;
                    return { ...p, pct, x: p.tToLimitS === null ? end : x(p.tToLimitS), y: y(unit === "pct" ? pct : p.torqueNm) };
                }),
            };
        }),
    };
}

// One point, by the index of its series and its place in it.
export interface PointAt { s: number; p: number }

export interface Reader {
    at: PointAt | null;
    // The one point Tab stops on; arrow keys move from there.
    tab: PointAt;
    onFocus: (at: PointAt) => void;
    onBlur: () => void;
    onKey: (e: KeyboardEvent, at: PointAt) => void;
}

const same = (a: PointAt | null, s: number, p: number) => a?.s === s && a.p === p;
const line = (ps: PlotPoint[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");
const pointText = (s: Series, p: ThermalPoint) => `${s.label}: ${p.torqueNm} N·m ${heldFor(s.run, p)}`;

export function Curve({ s, i, reader }: { s: PlotSeries; i: number; reader?: Reader }) {
    const split = s.heldDash === undefined ? s.points.length : s.points.filter((p) => p.tToLimitS !== null).length;
    const rest = s.points.slice(Math.max(0, split - 1));
    const [r, held] = reader ? [3.4, 5] : [2.2, 3.6];
    const dim = reader?.at && reader.at.s !== i;
    return <g className={`bm-series${dim ? " is-dim" : ""}`} data-series={s.run.actuatorId}>
        <polyline points={line(s.points.slice(0, split))} fill="none" stroke={s.stroke} strokeDasharray={s.dash} strokeWidth={1.8} />
        {rest.length > 1 ? <polyline points={line(rest)} fill="none" stroke={s.stroke} strokeDasharray={s.heldDash} strokeWidth={1.8} /> : null}
        {s.points.map((p, j) => {
            const open = p.tToLimitS === null;
            const dot = { cx: p.x, cy: p.y, r: open ? held : r, fill: open ? "var(--black)" : s.stroke, stroke: s.stroke };
            if (!reader) return <circle key={p.torqueNm} {...dot}><title>{pointText(s, p)}</title></circle>;
            return <circle
                key={p.torqueNm}
                {...dot}
                strokeWidth={open ? 1.8 : 1}
                className={`bm-dot${same(reader.at, i, j) ? " is-on" : ""}`}
                role="img"
                aria-label={pointText(s, p)}
                data-point={`${i}-${j}`}
                tabIndex={same(reader.tab, i, j) ? 0 : -1}
                onFocus={() => reader.onFocus({ s: i, p: j })}
                onBlur={reader.onBlur}
                onKeyDown={(e) => reader.onKey(e, { s: i, p: j })}
            />;
        })}
    </g>;
}

export function ThermalPlot({ layout, title, reader, heldLabel = "∞", children }: { layout: ThermalLayout; title: string; reader?: Reader; heldLabel?: string; children?: ReactNode }) {
    const { frame, series, unit, end } = layout;
    const yLabel = unit === "pct" ? "% of measured peak" : "Torque (N·m, log)";
    return <svg viewBox={`0 0 ${frame.w} ${frame.h}`} role={reader ? "group" : "img"} aria-label={title}>
        {reader ? null : <title>{title}</title>}
        <Axes frame={frame} xTicks={layout.xTicks} yTicks={layout.yTicks} x={layout.x} y={layout.y} xLabel="Time to thermal limit (log)" yLabel={yLabel} xText={timeText} />
        <text x={end} y={frame.h - frame.pad.b + 16} textAnchor="middle" className="bm-held-tick">{heldLabel}</text>
        {children}
        {series.map((s, i) => <Curve key={`${s.run.actuatorId}/${s.run.runId}`} s={s} i={i} reader={reader} />)}
    </svg>;
}
