import { type KeyboardEvent, type ReactNode, useId, useMemo, useRef, useState } from "react";
import type { MarketPoint, MarketPointKind, MarketSeries } from "../../../../src/market/types";
import { useWidth } from "../flows/use-width";
import { Fold } from "../ui/Fold";
import { InfoTip } from "../ui/InfoTip";
import { ProjectedTag } from "./Projected";
import { layoutProjection } from "./projection-layout";
import "./projection.css";

// The site's chart hues, ordered so neighbours stay apart for colour-blind
// readers; end labels, marker shapes and the legend back the colour up.
const PROJECTION_COLORS = ["#4dabf7", "#ffb547", "#9775fa", "#51cf66", "#ff6b9a", "#ffe066"];

const KIND_LABEL: Record<MarketPointKind, string> = { actual: "Actual", estimate: "Estimate", projection: "Projected" };

const plain = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });

export interface ProjectionChartProps {
    // Shown above the chart, and names it for assistive tech and the table.
    title: string;
    // How to read these figures; goes behind the info icon by the title.
    note?: string;
    series: readonly MarketSeries[];
    // Log value axis, when forecasts differ by orders of magnitude.
    log?: boolean;
    height?: number;
    // First year on the axis, when it is earlier than the first figure.
    start?: number;
    // Value with its unit, e.g. "$38B". Used on labels and tooltip.
    format?: (v: number) => string;
    // Every published digit, for the table; our own estimates keep `format`.
    formatExact?: (v: number) => string;
    // The page's citation for a series, e.g. a <FootnoteRef>.
    renderSources?: (s: MarketSeries) => ReactNode;
    colors?: Readonly<Record<string, string>>;
}

// Market size over time, one line per source: counted years solid and filled,
// projections dashed and hollow in a hatched zone after the last counted year,
// published ranges shaded. A line that joins a past year to a forecast is only
// dotted before that zone: nobody measured the years between. Point, tap or use the arrow keys to read a year;
// press a legend entry to single out one source.
export function ProjectionChart({ title, note, series, log = false, height = 340, start, format = plain, formatExact = format, renderSources, colors }: ProjectionChartProps) {
    const { ref, width } = useWidth<HTMLDivElement>(720);
    const [year, setYear] = useState<number | null>(null);
    const [picked, setPicked] = useState<string | null>(null);
    const hits = useRef(new Map<number, HTMLButtonElement>());
    const clip = useId();
    const layout = useMemo(() => {
        const longest = Math.max(...series.map((s) => format(s.points[s.points.length - 1]?.value ?? 0).length));
        return layoutProjection(series, { width, height, pad: { l: 48, r: 14 + longest * 7, t: 24, b: 28 } }, log, start);
    }, [series, width, height, log, format, start]);
    const { years, x, y, lastActual } = layout;
    const color = (s: MarketSeries) => colors?.[s.id] ?? (PROJECTION_COLORS[series.indexOf(s) % PROJECTION_COLORS.length] as string);
    const top = 24;
    const bottom = height - 28;
    const step = (x(years[years.length - 1] as number) - x(years[0] as number)) / Math.max(1, (years[years.length - 1] as number) - (years[0] as number));
    // The divider sits half a year after the last counted year.
    const divider = lastActual !== null && years.some((v) => v > lastActual) ? x(lastActual + 0.5) : null;
    const hasFuture = series.some((s) => s.points.some((p) => p.kind === "projection"));
    // Where the projected zone starts; the whole plot when nothing was counted.
    const from = divider ?? 48;
    const rows = year === null ? [] : series.flatMap((s) => s.points.filter((p) => p.year === year).map((p) => ({ s, p })));

    const onKey = (e: KeyboardEvent, i: number) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: years.length - 1 }[e.key];
        if (e.key === "Escape") return setYear(null);
        const next = to === undefined ? undefined : years[to];
        if (next === undefined) return;
        e.preventDefault();
        hits.current.get(next)?.focus();
    };
    // Each year's hit column reaches halfway to its neighbours.
    const column = (i: number) => {
        const at = x(years[i] as number);
        const from = i === 0 ? at - step / 2 : (x(years[i - 1] as number) + at) / 2;
        const to = i === years.length - 1 ? at + step / 2 : (at + x(years[i + 1] as number)) / 2;
        return { left: from, width: Math.max(1, to - from) };
    };

    return (
        <figure className="pch-chart" aria-label={title}>
            <div className="pch-head">
                <h3>{title}</h3>
                <InfoTip label={`About ${title}`}>
                    {note && <span>{note}</span>}
                    {series.map((s) => {
                        const text = about(s);
                        return (
                            text && (
                                <span key={s.id}>
                                    <b>{s.label}</b> {text}
                                </span>
                            )
                        );
                    })}
                    <span>Only the dots are figures; the lines just join them.</span>
                </InfoTip>
            </div>
            <div className="pch-stage" ref={ref} style={{ height }} onPointerLeave={(e) => e.pointerType === "mouse" && setYear(null)}>
                <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
                    <clipPath id={clip}>
                        <rect x={0} y={top - 8} width={width} height={bottom - top + 16} />
                    </clipPath>
                    <clipPath id={`${clip}-past`}>
                        <rect x={0} y={0} width={divider ?? 0} height={height} />
                    </clipPath>
                    <clipPath id={`${clip}-later`}>
                        <rect x={divider ?? 0} y={0} width={width} height={height} />
                    </clipPath>
                    <pattern id={`${clip}-hatch`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line className="pch-hatch" x1="0" y1="0" x2="0" y2="9" />
                    </pattern>
                    {hasFuture && (
                        <>
                            <rect className="pch-future" x={from} y={top} width={Math.max(0, width - from)} height={bottom - top} />
                            <rect fill={`url(#${clip}-hatch)`} x={from} y={top} width={Math.max(0, width - from)} height={bottom - top} />
                        </>
                    )}
                    {y.ticks.map((t) => (
                        <g key={t}>
                            <line className="pch-grid" x1={48} x2={width} y1={y.at(t)} y2={y.at(t)} />
                            <text className="pch-axis" x={42} y={y.at(t) + 3} textAnchor="end">
                                {format(t)}
                            </text>
                        </g>
                    ))}
                    {layout.yearTicks.map((t) => (
                        <text key={t} className="pch-axis" x={x(t)} y={height - 8} textAnchor="middle">
                            {t}
                        </text>
                    ))}
                    {hasFuture && <rect className="pch-zone" x={from} y={top} width={Math.max(0, width - from - 1)} height={bottom - top} />}
                    {year !== null && <line className="pch-cross" x1={x(year)} x2={x(year)} y1={top} y2={bottom} />}
                    {layout.series.map(({ s, pts, segments, bands, whiskers, end }) => (
                        <g key={s.id} className={`pch-series${picked && picked !== s.id ? " is-dim" : ""}`} style={{ color: color(s) }}>
                            <g clipPath={`url(#${clip})`}>
                                {bands.map((d) => (
                                    <path key={d} className="pch-band" d={d} />
                                ))}
                            </g>
                            {whiskers.map((w) => (
                                <rect key={w.x} className="pch-whisker" x={w.x - 5} y={Math.min(w.y0, w.y1)} width={10} height={Math.abs(w.y1 - w.y0)} />
                            ))}
                            {segments.map((g) =>
                                g.dashed ? (
                                    <g key={g.d}>
                                        {divider !== null && <path className="pch-line is-link" d={g.d} strokeDasharray="1 6" clipPath={`url(#${clip}-past)`} />}
                                        <path className="pch-line" d={g.d} strokeDasharray="6 4" clipPath={`url(#${clip}-later)`} />
                                    </g>
                                ) : (
                                    <path key={g.d} className="pch-line" d={g.d} />
                                ),
                            )}
                            {pts.map(({ p, x: px, y: py }) => (
                                <circle key={p.year} className={`pch-dot${p.kind === "projection" ? " is-projected" : ""}`} cx={px} cy={py} r={p.year === year ? 5.5 : 4} />
                            ))}
                            <EndLabel text={format(end.value)} x={end.x} y={end.y} divider={divider} crowded={layout.series.some((o) => o.pts.some((p) => p.x === end.x && p.y < end.y && end.y - p.y < 26))} />
                        </g>
                    ))}
                </svg>
                {hasFuture && (
                    <span className="pch-zone-tag" style={{ left: from }}>
                        <ProjectedTag />
                    </span>
                )}
                {years.map((v, i) => (
                    <button
                        key={v}
                        type="button"
                        className="pch-hit"
                        ref={(el) => {
                            if (el) hits.current.set(v, el);
                            else hits.current.delete(v);
                        }}
                        style={{ ...column(i), top, height: bottom - top }}
                        // One tab stop for the chart; arrow keys move between years.
                        tabIndex={(year ?? years[0]) === v ? 0 : -1}
                        aria-label={`${v}: ${series.flatMap((s) => s.points.filter((p) => p.year === v).map((p) => `${s.label} ${format(p.value)}, ${KIND_LABEL[p.kind].toLowerCase()}`)).join("; ")}`}
                        onPointerEnter={() => setYear(v)}
                        onFocus={() => setYear(v)}
                        onBlur={() => setYear(null)}
                        onClick={() => setYear(v)}
                        onKeyDown={(e) => onKey(e, i)}
                    />
                ))}
                {year !== null && rows.length > 0 && (
                    <div className="pch-tip" style={x(year) > width / 2 ? { right: width - x(year) + 12, top } : { left: x(year) + 12, top }}>
                        <b>{year}</b>
                        {rows.map(({ s, p }) => (
                            <TipRow key={s.id} s={s} p={p} color={color(s)} format={format} />
                        ))}
                    </div>
                )}
            </div>
            <ul className="pch-legend">
                {series.map((s) => (
                    <li key={s.id}>
                        <button type="button" aria-pressed={picked === s.id} onClick={() => setPicked(picked === s.id ? null : s.id)}>
                            <svg className="pch-key" width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" style={{ color: color(s) }}>
                                {s.points.length > 1 && <path className="pch-line" d="M0,5H22" strokeDasharray={s.points.slice(1).every((p) => p.kind === "projection") ? "5 4" : undefined} />}
                                <circle className={`pch-dot${s.points.every((p) => p.kind === "projection") ? " is-projected" : ""}`} cx="11" cy="5" r="4" />
                            </svg>
                            <span className="pch-name">{s.label}</span>
                        </button>
                        {s.own && <span className="mk-own">our estimate</span>}
                        {renderSources?.(s)}
                    </li>
                ))}
            </ul>
            <Fold title="Every figure" count={series.reduce((n, s) => n + s.points.length, 0)}>
                <div className="pch-table-wrap">
                    <table className="pch-table">
                        <caption>{title}</caption>
                        <thead>
                            <tr>
                                <th scope="col">Source</th>
                                <th scope="col">Year</th>
                                <th scope="col">Value</th>
                                <th scope="col">Range</th>
                                <th scope="col">Kind</th>
                                <th scope="col">Note</th>
                            </tr>
                        </thead>
                        <tbody>
                            {series.flatMap((s) =>
                                s.points.map((p) => (
                                    <tr key={`${s.id}-${p.year}`}>
                                        <th scope="row">{s.label}</th>
                                        <td>{p.year}</td>
                                        <td>{(s.own ? format : formatExact)(p.value)}</td>
                                        <td>{range(p, s.own ? format : formatExact)}</td>
                                        <td>{KIND_LABEL[p.kind]}</td>
                                        <td className="pch-note">{p.note ?? ""}</td>
                                    </tr>
                                )),
                            )}
                        </tbody>
                    </table>
                </div>
            </Fold>
        </figure>
    );
}

// The last value, right of its dot; above it when a counted figure would
// otherwise run into the projected zone, or below it when another dot is there.
function EndLabel({ text, x, y, divider, crowded }: { text: string; x: number; y: number; divider: number | null; crowded: boolean }) {
    const above = divider !== null && x < divider && x + 10 + text.length * 7 > divider;
    if (above && crowded)
        return (
            <text className="pch-end" x={x + 3} y={y + 18}>
                {text}
            </text>
        );
    return (
        <text className="pch-end" x={above ? x : x + 10} y={above ? y - 10 : y + 4} textAnchor={above ? "middle" : undefined}>
            {text}
        </text>
    );
}

// A series' line in the info popup. The date is left out when its label
// already gives the year.
const about = (s: MarketSeries) => [s.brief ?? s.scope, s.published && !/\d{4}/.test(s.label) ? `Published ${s.published}.` : ""].filter(Boolean).join(" ");

const range = (p: MarketPoint, format: (v: number) => string) => (p.low !== undefined && p.high !== undefined ? `${format(p.low)} to ${format(p.high)}` : "");

function TipRow({ s, p, color, format }: { s: MarketSeries; p: MarketPoint; color: string; format: (v: number) => string }) {
    const span = range(p, format);
    return (
        <span className="pch-tip-row">
            <i style={{ background: color }} />
            <span className="pch-tip-name">{s.label}</span>
            <strong>{format(p.value)}</strong>
            <small>
                {KIND_LABEL[p.kind]}
                {span ? `, ${span}` : ""}
            </small>
        </span>
    );
}
