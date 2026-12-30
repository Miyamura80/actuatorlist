import { BENCHMARKS_PATH } from "../../../../src/paths";
import { type BenchmarkRun, INDEPENDENCE_LABEL, ORIGIN_LABEL } from "../../../../src/benchmarks";
import { ActuatorLogo } from "../logos/ActuatorLogo";
import { Axes, type Pad, ticks } from "./axes";
import { type Series, ThermalPlot, thermalLayout } from "./thermal-plot";
import "./benchmarks.css";

// Shared SVG charts for measured runs: the T-N overlay (/benchmarks, the
// Measured panel, /compare) and thermal derating. Series differ by stroke
// pattern and a direct label, not by hue, so the overlay stays monochrome.

export const SERIES = [
    { stroke: "var(--cyan)", dash: "" },
    { stroke: "var(--text)", dash: "6 4" },
    { stroke: "var(--cyan-dim)", dash: "2 3" },
    { stroke: "var(--muted)", dash: "10 3 2 3" },
] as const;

export const MAX_OVERLAY = SERIES.length;

export type { Series };

export const runHref = (r: Pick<BenchmarkRun, "actuatorId" | "runId">) =>
    `${BENCHMARKS_PATH}#run=${r.actuatorId}/${r.runId}`;

// Round up to 1, 2 or 5 times a power of ten.
export function niceMax(v: number): number {
    if (v <= 0) return 1;
    const p = 10 ** Math.floor(Math.log10(v));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

export function OriginBadge({ run }: { run: BenchmarkRun }) {
    return <span className={`bm-badge bm-badge-${run.origin}`} title={run.sourceKind ? `${ORIGIN_LABEL[run.origin]}: ${run.sourceKind}` : ORIGIN_LABEL[run.origin]}>
        {ORIGIN_LABEL[run.origin]}{run.sourceKind ? <small>{run.sourceKind}</small> : null}
    </span>;
}

export function IndependenceBadge({ run }: { run: BenchmarkRun }) {
    return <span className={`bm-badge bm-indep bm-indep-${run.independence}`} title={run.independenceNote}>{INDEPENDENCE_LABEL[run.independence]}</span>;
}

const W = 640;
const H = 300;
const PAD: Pad = { l: 52, r: 16, t: 14, b: 40 };
const FRAME = { w: W, h: H, pad: PAD };
const IW = W - PAD.l - PAD.r;
const IH = H - PAD.t - PAD.b;

// Torque against speed for up to four runs.
export function TnChart({ series, title }: { series: Series[]; title: string }) {
    const shown = series.filter((s) => s.run.torqueSpeed?.length).slice(0, MAX_OVERLAY);
    const pts = shown.flatMap((s) => s.run.torqueSpeed ?? []);
    if (pts.length === 0) return null;
    const xMax = niceMax(Math.max(...pts.map((p) => p.rpm)));
    const yMax = niceMax(Math.max(...pts.map((p) => p.torqueNm)));
    const x = (v: number) => PAD.l + (v / xMax) * IW;
    const y = (v: number) => PAD.t + IH - (v / yMax) * IH;
    return <figure className="bm-chart bm-tn">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
            <title>{title}</title>
            <Axes frame={FRAME} xTicks={ticks(xMax)} yTicks={ticks(yMax)} x={x} y={y} xLabel="Speed (rpm)" yLabel="Torque (N·m)" />
            {shown.map((s, i) => {
                const st = SERIES[i] ?? SERIES[0];
                const tn = s.run.torqueSpeed ?? [];
                const first = tn[0];
                return <g key={`${s.run.actuatorId}/${s.run.runId}`} className="bm-series" data-series={s.run.actuatorId}>
                    <polyline points={tn.map((p) => `${x(p.rpm)},${y(p.torqueNm)}`).join(" ")} fill="none" stroke={st.stroke} strokeDasharray={st.dash} strokeWidth={1.8} />
                    {tn.map((p) => <circle key={p.rpm} cx={x(p.rpm)} cy={y(p.torqueNm)} r={2.2} fill={st.stroke}><title>{`${s.label}: ${p.torqueNm} N·m at ${p.rpm} rpm${p.efficiency === undefined ? "" : `, ${Math.round(p.efficiency * 100)}% efficient`}`}</title></circle>)}
                    {first ? <text x={Math.min(x(first.rpm) + 6, W - PAD.r - 4)} y={y(first.torqueNm) - 6} className="bm-direct" fill={st.stroke}>{s.label}</text> : null}
                </g>;
            })}
        </svg>
        <figcaption>
            <ul className="bm-legend">
                {shown.map((s, i) => <li key={`${s.run.actuatorId}/${s.run.runId}`}>
                    <svg width="28" height="8" aria-hidden="true"><line x1="0" x2="28" y1="4" y2="4" stroke={SERIES[i]?.stroke} strokeDasharray={SERIES[i]?.dash} strokeWidth="2" /></svg>
                    {shown.length > 1 ? <ActuatorLogo id={s.run.actuatorId} /> : null}
                    <a href={runHref(s.run)}>{s.label}</a>
                    <span className="bm-mono">{s.run.rig.busV === null ? "bus not stated" : `${s.run.rig.busV} V`} · {s.run.dataMethod}</span>
                </li>)}
            </ul>
        </figcaption>
    </figure>;
}

// Torque as % of the run's peak against time to the thermal limit (log);
// points held without reaching the limit sit on the right edge. /heat
// draws the same plot larger, with a reading per point.
export function ThermalChart({ series, title }: { series: Series[]; title: string }) {
    const shown = series.filter((s) => s.run.thermal?.length).slice(0, MAX_OVERLAY).map((s, i) => ({ ...s, ...(SERIES[i] ?? SERIES[0]) }));
    if (shown.length === 0) return null;
    return <figure className="bm-chart bm-thermal">
        <ThermalPlot layout={thermalLayout(shown, { w: W, h: H, pad: PAD, unit: "pct" })} title={title} />
        <figcaption>
            <ul className="bm-legend">
                {shown.map((s) => <li key={`${s.run.actuatorId}/${s.run.runId}`}>
                    <svg width="28" height="8" aria-hidden="true"><line x1="0" x2="28" y1="4" y2="4" stroke={s.stroke} strokeDasharray={s.dash} strokeWidth="2" /></svg>
                    {shown.length > 1 ? <ActuatorLogo id={s.run.actuatorId} /> : null}
                    <a href={runHref(s.run)}>{s.label}</a>
                    <span className="bm-mono">{s.run.rig.ambientC === null ? "ambient not stated" : `${s.run.rig.ambientC} °C`}</span>
                </li>)}
            </ul>
        </figcaption>
    </figure>;
}
