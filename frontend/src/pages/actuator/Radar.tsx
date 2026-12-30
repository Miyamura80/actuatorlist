import { COLUMN_MAP, withUnit } from "../../lib/columns";
import { type Actuator, CATEGORY_MAP } from "../../types";
import { AXES, type AxisKey, profile } from "./profile";

const W = 400;
const H = 330;
const CX = W / 2;
const CY = H / 2;
const R = 112;
// Last place still shows as a small mark, not as nothing.
const reach = (at: number) => 0.1 + 0.9 * at;

function point(i: number, r: number): [number, number] {
    const t = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
    return [CX + Math.cos(t) * R * r, CY + Math.sin(t) * R * r];
}
const ring = (r: number) => AXES.map((_, i) => point(i, r).map((n) => n.toFixed(1)).join(",")).join(" ");

interface Props {
    actuator: Actuator;
    active: AxisKey | null;
    onActive: (key: AxisKey | null) => void;
}

// Where the part stands among its own type, one spoke per figure. An axis with
// no published figure leaves a gap instead of a guess.
export function Radar({ actuator: a, active, onActive }: Props) {
    const stands = profile(a);
    if (stands.filter(Boolean).length < 2) return null;
    const type = CATEGORY_MAP[a.category].label;
    const tips = stands.map((s, i) => (s ? point(i, reach(s.at)) : null));
    const now = AXES.findIndex((axis) => axis.key === active);
    const shown = stands[now];
    const say = (i: number) => {
        const s = stands[i];
        const { key, beats } = AXES[i];
        const figure = withUnit(COLUMN_MAP[key], a);
        if (COLUMN_MAP[key].value(a) == null) return "not published";
        return s ? `${figure}, ${beats} ${s.ahead} of ${s.of}` : `${figure}, too few to compare`;
    };
    return (
        <figure className="part-radar" data-unverified={!a.verified || undefined}>
            <div className="part-radar-plot">
                <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${a.name} against other ${type} parts. ${AXES.map((x, i) => `${x.label}: ${say(i)}`).join(". ")}.`}>
                    {[1, 0.775, 0.325].map((r) => <polygon key={r} className="part-ring" points={ring(r)} />)}
                    {AXES.map((axis, i) => {
                        const [x, y] = point(i, 1);
                        return <line key={axis.key} className="part-spoke" data-gap={!stands[i] || undefined} x1={CX} y1={CY} x2={x} y2={y} />;
                    })}
                    {tips.map((p, i) => {
                        const next = tips[(i + 1) % tips.length];
                        return p && next && <path key={AXES[i].key} className="part-slice" d={`M${CX},${CY}L${p}L${next}Z`} />;
                    })}
                    {tips.map((p, i) => {
                        const next = tips[(i + 1) % tips.length];
                        return p && next && <path key={AXES[i].key} className="part-edge" d={`M${p}L${next}`} />;
                    })}
                    <polygon className="part-typical" points={ring(reach(0.5))} />
                    {tips.map((p, i) => p && (
                        <circle key={AXES[i].key} className="part-tip" data-on={i === now || undefined} cx={p[0]} cy={p[1]} r={i === now ? 6.5 : 4.5} />
                    ))}
                </svg>
                {AXES.map((axis, i) => {
                    const [x, y] = point(i, 1.13);
                    const side = Math.abs(x - CX) < 8 ? (y < CY ? "top" : "bottom") : x > CX ? "right" : "left";
                    return (
                        <button
                            type="button"
                            key={axis.key}
                            className="part-axis"
                            data-side={side}
                            data-gap={!stands[i] || undefined}
                            aria-pressed={active === axis.key}
                            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
                            onMouseEnter={() => onActive(axis.key)}
                            onMouseLeave={() => onActive(null)}
                            onFocus={() => onActive(axis.key)}
                            onBlur={() => onActive(null)}
                            onClick={() => onActive(axis.key)}
                        >
                            {axis.label}
                        </button>
                    );
                })}
            </div>
            <figcaption aria-live="polite">
                {now >= 0
                    ? <><b>{withUnit(COLUMN_MAP[AXES[now].key], a)}</b>{shown ? ` ${AXES[now].beats} ${shown.ahead} of ${shown.of}` : COLUMN_MAP[AXES[now].key].value(a) == null ? " not published" : " too few to compare"}</>
                    : <><i className="part-typical-key" aria-hidden="true" />Typical {type}</>}
            </figcaption>
        </figure>
    );
}
