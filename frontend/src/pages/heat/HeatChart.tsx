import { type CSSProperties, type KeyboardEvent, type PointerEvent, type MouseEvent, useMemo, useState } from "react";
import { heatRuns, heldFor } from "../../../../src/benchmarks/heat";
import { type PlotPoint, type PointAt, ThermalPlot, type ThermalSeries, type TorqueUnit, thermalLayout } from "../../components/benchmarks/thermal-plot";
import { ActuatorLogo } from "../../components/logos/ActuatorLogo";
import { ACTUATORS } from "../../lib/data";
import { spreadLabels } from "../patents/label-layout";
import { useWidth } from "../prices/chart";
import { colorAt } from "../trends/scale";
import "../../components/benchmarks/benchmarks.css";
import "./heat.css";

export const nameOf = (id: string) => ACTUATORS.find((a) => a.id === id)?.name ?? id;

const PHONE = 560;
// How near the pointer or a tap must be to a point to read it, in px.
const REACH = 44;
const LABEL_GAP = { wide: 22, phone: 19 };
const TIP_W = 196;

const SERIES: ThermalSeries[] = heatRuns().map((run, i) => ({ run, label: nameOf(run.actuatorId), stroke: colorAt(i), dash: "", heldDash: "2 4" }));

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const swatch = (color: string) => ({ "--curve": color }) as CSSProperties;

function Tip({ s, p, also, width }: { s: ThermalSeries; p: PlotPoint; also: string[]; width: number }) {
    const below = p.y < 120;
    const left = clamp(p.x, TIP_W / 2, width - TIP_W / 2);
    return <div className={`hc-tip${below ? " is-below" : ""}`} style={{ ...swatch(s.stroke), left, top: p.y, width: TIP_W }} aria-hidden="true">
        <span className="hc-tip-name">{s.label}</span>
        <b>{p.torqueNm} N·m</b>
        <span>{heldFor(s.run, p)}</span>
        <small>{Math.round(p.pct)}% of its measured peak</small>
        {also.length ? <small>Same spot: {also.join(", ")}</small> : null}
    </div>;
}

// Every curve on one time axis. Hover, tap or the arrow keys read a point;
// each curve's name, at its open point, links to the actuator.
export function HeatChart({ unit, height }: { unit: TorqueUnit; height?: number }) {
    const [ref, width] = useWidth(1072);
    // A point reached by tap or keyboard stays until left; hover passes over it.
    const [pin, setPin] = useState<PointAt | null>(null);
    const [hover, setHover] = useState<PointAt | null>(null);
    const [tab, setTab] = useState<PointAt>({ s: 0, p: 0 });
    const at = hover ?? pin;
    const phone = width < PHONE;
    const layout = useMemo(() => {
        const pad = phone ? { l: 48, r: 88, t: 16, b: 44 } : { l: 56, r: 190, t: 16, b: 44 };
        return thermalLayout(SERIES, { w: width, h: height ?? (phone ? 420 : 480), pad, unit });
    }, [width, height, phone, unit]);
    const { frame, series, end } = layout;
    const bottom = frame.h - frame.pad.b;
    const bandX = frame.w - frame.pad.r - 24;
    const labelY = spreadLabels(series.map((s) => s.points.at(-1)?.y ?? 0), phone ? LABEL_GAP.phone : LABEL_GAP.wide, frame.pad.t, bottom);

    const nearest = (e: PointerEvent | MouseEvent): PointAt | null => {
        const box = ref.current?.getBoundingClientRect();
        if (!box) return null;
        const px = e.clientX - box.left;
        const py = e.clientY - box.top;
        const all = series.flatMap((s, i) => s.points.map((p, j) => ({ at: { s: i, p: j }, d: Math.hypot(p.x - px, p.y - py) })));
        const best = all.reduce((a, b) => (b.d < a.d ? b : a));
        return best.d <= REACH ? best.at : null;
    };
    const onLabel = (e: { target: EventTarget }) => (e.target as Element).closest("a") !== null;

    // Left and right walk a curve; up and down change curve at about the same time.
    const onKey = (e: KeyboardEvent, from: PointAt) => {
        if (e.key === "Escape") {
            setPin(null);
            setHover(null);
            return;
        }
        const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
        if (!step) return;
        e.preventDefault();
        const [ds = 0, dp = 0] = step;
        const s = (from.s + ds + series.length) % series.length;
        const points = series[s]?.points ?? [];
        const x = series[from.s]?.points[from.p]?.x ?? 0;
        const p = ds === 0
            ? clamp(from.p + dp, 0, points.length - 1)
            : points.reduce((best, q, i) => (Math.abs(q.x - x) < Math.abs((points[best]?.x ?? 0) - x) ? i : best), 0);
        ref.current?.querySelector<SVGElement>(`[data-point="${s}-${p}"]`)?.focus();
    };

    const read = at ? series[at.s] : undefined;
    const point = at ? read?.points[at.p] : undefined;
    // Other curves with a point exactly here, which this one covers.
    const also = point ? series.filter((s) => s !== read && s.points.some((p) => Math.hypot(p.x - point.x, p.y - point.y) < 2)).map((s) => s.label) : [];
    return <div
        className="hc-chart bm-chart"
        ref={ref}
        style={{ height: frame.h }}
        onPointerMove={(e) => {
            if (e.pointerType === "mouse" && !onLabel(e)) setHover(nearest(e));
        }}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
            if (!onLabel(e)) setPin(nearest(e));
        }}
    >
        <ThermalPlot
            layout={layout}
            title="Torque against the time each actuator held it. Arrow keys move between points."
            heldLabel="held"
            reader={{
                at,
                tab,
                onFocus: (next) => {
                    setPin(next);
                    setTab(next);
                },
                onBlur: () => setPin(null),
                onKey,
            }}
        >
            <rect x={bandX} y={frame.pad.t} width={frame.w - frame.pad.r - bandX} height={bottom - frame.pad.t} className="hc-band" />
            {point ? <path className="hc-guide" d={`M${frame.pad.l},${point.y}H${point.x}V${bottom}`} /> : null}
            {series.map((s, i) => {
                const y = s.points.at(-1)?.y ?? 0;
                return <path key={s.run.actuatorId} className="hc-leader" stroke={s.stroke} d={`M${end + 6},${y}L${end + 16},${labelY[i]}`} />;
            })}
        </ThermalPlot>
        {series.map((s, i) => <a
            key={s.run.actuatorId}
            className={`hc-label${at && at.s !== i ? " is-dim" : ""}`}
            href={`/actuators/${s.run.actuatorId}`}
            style={{ ...swatch(s.stroke), left: end + 18, top: labelY[i] }}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover({ s: i, p: -1 })}
            onPointerLeave={() => setHover(null)}
        >
            {phone ? null : <ActuatorLogo id={s.run.actuatorId} />}
            {phone ? s.label.replace(" Micromotor", "") : s.label}
        </a>)}
        {read && point ? <Tip s={read} p={point} also={also} width={width} /> : null}
    </div>;
}
