import { useState } from "react";
import type { Actuator } from "../types";
import { canonicalBrand } from "../lib/brands";
import { frontierPath, paretoFront } from "../lib/pareto";
import { activation } from "../lib/svg-link";
import { ChartTip } from "./ChartTip";
import { CompanyLogo } from "./CompanyLogo";

interface Props {
    actuators: Actuator[];
    onSelect?: (id: string) => void;
}

const W = 1176;
const H = 580;
const M = { top: 40, right: 24, bottom: 52, left: 44 };

const PRICE_TICKS = [25, 50, 100, 200, 500, 1000, 2000];
const DENSITY_STEP = 50;
// Makers with fewer plotted actuators than this are not worth a toggle.
const MIN_MAKER = 2;

// Torque density against price. Only the frontier is lit; picking a maker
// lights that maker instead, so there is never more than one thing to look at.
export function Scatter({ actuators, onSelect }: Props) {
    const [maker, setMaker] = useState<string | null>(null);
    const [hover, setHover] = useState<string | null>(null);
    const rows = actuators
        .map((a) => ({ a, brand: canonicalBrand(a.brand), price: a.price_usd as number, dens: a.torque_density_nm_per_kg as number }))
        .filter((r) => r.price > 0 && r.dens > 0);
    if (rows.length === 0) return null;

    const prices = rows.map((r) => r.price);
    const denss = rows.map((r) => r.dens);
    const minP = Math.min(...prices, 25) * 0.9;
    const maxP = Math.max(...prices, 1000) * 1.1;
    const maxD = Math.max(...denss) * 1.05;
    const lx = (p: number) =>
        M.left + ((Math.log10(p) - Math.log10(minP)) / (Math.log10(maxP) - Math.log10(minP))) * (W - M.left - M.right);
    const ly = (d: number) => H - M.bottom - (d / maxD) * (H - M.top - M.bottom);

    const front = paretoFront(
        rows,
        (r) => r.price,
        (r) => r.dens,
    );
    const pts = rows.map((r, i) => ({ ...r, x: lx(r.price), y: ly(r.dens), front: front[i] as boolean }));
    const frontPath = frontierPath(pts.filter((p) => p.front));
    const lit = (p: (typeof pts)[number]) => (maker ? p.brand === maker : p.front);

    // "Dense and cheap": under the median price, over the median density.
    const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] as number;
    const medP = median(prices);
    const medD = median(denss);

    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.brand, (counts.get(r.brand) ?? 0) + 1);
    const makers = [...counts].filter(([, n]) => n >= MIN_MAKER).sort((a, b) => b[1] - a[1]);
    const tip = pts.find((p) => p.a.id === hover);

    return (
        <>
            <div className="chips maker-strip" role="group" aria-label="Light up one maker">
                {makers.map(([name, n]) => (
                    <button
                        type="button"
                        key={name}
                        className="chip"
                        data-on={maker === name}
                        aria-pressed={maker === name}
                        onClick={() => setMaker(maker === name ? null : name)}
                    >
                        <CompanyLogo name={name} size={16} />
                        {name} <span className="chip-count">{n}</span>
                    </button>
                ))}
            </div>
            <div className="chart-scroll">
                <div className="chart-stage">
                    <svg className="scatter" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Torque density versus price">
                        <rect x={M.left} y={M.top} width={lx(medP) - M.left} height={ly(medD) - M.top} className="quadrant" />
                        {Array.from({ length: Math.floor(maxD / DENSITY_STEP) + 1 }, (_, i) => i * DENSITY_STEP).map((d) => (
                            <g key={d}>
                                <line x1={M.left} x2={W - M.right} y1={ly(d)} y2={ly(d)} className="grid" />
                                <text x={M.left - 12} y={ly(d) + 4} className="axis-tick" textAnchor="end">
                                    {d}
                                </text>
                            </g>
                        ))}
                        {PRICE_TICKS.filter((t) => t >= minP && t <= maxP).map((t) => (
                            <text key={t} x={lx(t)} y={H - M.bottom + 22} className="axis-tick" textAnchor="middle">
                                ${t.toLocaleString("en-US")}
                            </text>
                        ))}
                        {frontPath && <path d={frontPath} className={maker ? "pareto pareto-off" : "pareto"} />}
                        {/* Lit points paint last, over the field. */}
                        {[...pts]
                            .sort((a, b) => Number(lit(a)) - Number(lit(b)))
                            .map((p) => {
                                // Up and to the left of a frontier point is empty by definition,
                                // so its label goes there unless the axis is in the way.
                                const start = p.x < M.left + 210;
                                return (
                                    <g
                                        key={p.a.id}
                                        className="dot-g"
                                        {...(onSelect ? activation(p.a.name, () => onSelect(p.a.id)) : {})}
                                        onPointerEnter={() => setHover(p.a.id)}
                                        onPointerLeave={() => setHover(null)}
                                        onFocus={() => setHover(p.a.id)}
                                        onBlur={() => setHover(null)}
                                    >
                                        <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
                                        <circle cx={p.x} cy={p.y} r={lit(p) ? 6 : 4.5} className={lit(p) ? "dot dot-front" : "dot"} />
                                        {p.front && !maker && (
                                            <text x={start ? p.x - 4 : p.x - 12} y={start ? p.y + 22 : p.y - 14} className="dot-label" textAnchor={start ? "start" : "end"}>
                                                {p.a.name}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        <text x={W - M.right} y={H - 6} className="axis-label" textAnchor="end">
                            Price, USD (log)
                        </text>
                        <text x={0} y={16} className="axis-label">
                            Torque density, N{"·"}m/kg
                        </text>
                    </svg>
                    {tip && (
                        <ChartTip x={tip.x} y={tip.y} w={W} h={H} title={tip.a.name}>
                            <span>{tip.brand}</span>
                            <span className="chart-tip-n">
                                ${Math.round(tip.price).toLocaleString("en-US")} {"·"} {Math.round(tip.dens)} N{"·"}m/kg
                            </span>
                        </ChartTip>
                    )}
                </div>
            </div>
        </>
    );
}
