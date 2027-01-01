import { type KeyboardEvent, type PointerEvent, useId, useState } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { METAL_EVENTS } from "../../../../../src/supply-chain/metals/events";
import {
    BASIS_LABEL,
    MARKET_LABEL,
    NDPR_PRICE_FLOOR,
    PRICE_SERIES,
    type PricePoint,
    type PriceSeries,
    linePoints,
    priceSpreads,
} from "../../../../../src/supply-chain/metals/prices";
import type { Sourced } from "../../../../../src/supply-chain/sourced";
import { getSource } from "../../../../../src/supply-chain/sources";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { spreadLabels } from "../../patents/label-layout";
import { useWidth } from "../../prices/chart";
import { PRICE_GROUPS, type Group, colorOf } from "./price-groups";
import { PriceReadout, monthText, readoutText, rowsAt } from "./PriceReadout";

// 4. Prices: every cited point of every metal on one time axis, log scale by
// default, one colour per element. Solid lines are export (FOB China) or LME
// prices, dashed lines China domestic; event pins sit on the time axis.
// Pointing, tapping or the arrow keys read every metal in one month.

const FIRST_YEAR = 2011;
const END_YEAR = 2027;
// An event from before the axis is pinned at its start.
const FIRST_DAY = Date.UTC(FIRST_YEAR, 0, 1);
const ZOOMS = [
    { from: FIRST_YEAR, label: "All" },
    { from: END_YEAR - 5, label: "5 years" },
];
const LOG = [1, 5000] as const;
const LOG_TICKS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const PHONE = 560;

function when(p: PricePoint): number {
    if (p.basis === "annual-average") return Date.UTC(Number(p.date), 6, 1);
    if (p.basis === "monthly-average") return eventTime(`${p.date}-15`);
    return eventTime(p.date);
}

function eventTime(date: string): number {
    const [y, m = 7, d = 1] = date.split("-").map(Number);
    return Date.UTC(y ?? FIRST_YEAR, m - 1, d);
}

const usd = (s: Sourced<number>) => `$${s.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function describe(s: PriceSeries, p: PricePoint): string {
    const src = p.value.sources.map((id) => getSource(id)?.publisher ?? id).join(", ");
    return `${s.label}, ${MARKET_LABEL[s.market]}, ${p.date}: ${usd(p.value)}/kg (${BASIS_LABEL[p.basis]}). ${src}`;
}

// /policy links here at a date: ?event=<id> lights that pin and opens the
// event list, ?at=YYYY-MM draws a cursor at that month.
function readLink(search: string): { event: string | null; at: number | null } {
    const q = new URLSearchParams(search);
    const at = /^\d{4}-(0[1-9]|1[0-2])$/.test(q.get("at") ?? "") ? eventTime(q.get("at") ?? "") : null;
    return { event: q.get("event"), at: at !== null && at >= FIRST_DAY && at < Date.UTC(END_YEAR, 0, 1) ? at : null };
}

function Segments<T extends string | number>({ label, options, value, onPick }: { label: string; options: { id: T; label: string }[]; value: T; onPick: (id: T) => void }) {
    return <span className="mt-seg" role="group" aria-label={label}>
        {options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value}
            className={o.id === value ? "is-on" : undefined} onClick={() => onPick(o.id)}>{o.label}</button>)}
    </span>;
}

export function PriceChart() {
    const [link] = useState(() => readLink(typeof window === "undefined" ? "" : window.location.search));
    const [groups, setGroups] = useState<Group[]>(() => PRICE_GROUPS.map((g) => g.id));
    const [scale, setScale] = useState<"log" | "linear">("log");
    const [from, setFrom] = useState(FIRST_YEAR);
    // Months since the start of the shown range; a tap or key press keeps it.
    const [month, setMonth] = useState<number | null>(null);
    const [ref, width] = useWidth(720);
    const clip = useId();
    const phone = width < PHONE;
    const H = phone ? 380 : 480;
    const M = { l: 48, r: phone ? 58 : 44, t: 12, b: 50 };
    const bottom = H - M.b;
    const t0 = Date.UTC(from, 0, 1);
    const t1 = Date.UTC(END_YEAR, 0, 1);
    const x = (t: number) => M.l + ((t - t0) / (t1 - t0)) * (width - M.l - M.r);
    const inRange = (t: number) => t >= t0 && t < t1;

    const shown = PRICE_SERIES.filter((s) => groups.includes(s.element)).map((s) => ({ s, points: linePoints(s) }));
    const log = scale === "log";
    const max = 1.05 * Math.max(NDPR_PRICE_FLOOR.value, ...shown.flatMap(({ points }) => points.filter((p) => inRange(when(p))).map((p) => p.value.value)));
    const y = (v: number) => {
        const share = log ? Math.log(Math.max(v, LOG[0]) / LOG[0]) / Math.log(LOG[1] / LOG[0]) : v / max;
        return bottom - share * (bottom - M.t);
    };
    const yTicks = log ? LOG_TICKS : Array.from({ length: 9 }, (_, i) => Math.round((i / 8) * max));
    const years = Array.from({ length: END_YEAR - from }, (_, i) => from + i);
    const yearStep = Math.ceil(36 / (x(Date.UTC(from + 1, 0, 1)) - x(t0)));

    // One name per metal, at the end of its longest line.
    const ends: { id: string; label: string; color: string; cx: number; cy: number }[] = PRICE_GROUPS.flatMap((g) => {
        const line = shown.filter(({ s }) => s.element === g.id).sort((a, b) => b.points.length - a.points.length)[0];
        const p = line?.points.at(-1);
        return p ? [{ ...g, cx: x(when(p)), cy: y(p.value.value) }] : [];
    });
    // On a phone the price floor is named there too, clear of the lines.
    const floored = groups.some((g) => g === "nd" || g === "ndpr" || g === "pr");
    if (phone && floored) ends.push({ id: "floor", label: "US floor", color: "var(--text)", cx: width - M.r - 4, cy: y(NDPR_PRICE_FLOOR.value) });
    const endY = spreadLabels(ends.map((e) => e.cy), 14, M.t + 6, bottom - 6);

    const pins = METAL_EVENTS.map((e, i) => ({ e, i, t: Math.max(eventTime(e.date), FIRST_DAY) })).filter((p) => inRange(p.t));
    const pinX = spreadLabels(pins.map((p) => x(p.t)), 14, M.l + 4, width - M.r);

    const last = (END_YEAR - from) * 12 - 1;
    // The slider rests on the last month; the box only opens once one is picked.
    const read = new Date(Date.UTC(from, month ?? last, 1)).toISOString().slice(0, 7);
    const rows = rowsAt(read, groups);
    const cursor = month === null ? null : { x: x(Date.UTC(from, month, 15)) };
    const pick = (e: PointerEvent) => {
        const box = ref.current?.getBoundingClientRect();
        if (!box) return;
        const share = (e.clientX - box.left - M.l) / (width - M.l - M.r);
        setMonth(clamp(Math.floor(share * (last + 1)), 0, last));
    };
    const onKey = (e: KeyboardEvent) => {
        const cur = month ?? last;
        const next = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, PageDown: cur - 12, PageUp: cur + 12, Home: 0, End: last }[e.key];
        if (e.key === "Escape") setMonth(null);
        if (next === undefined) return;
        e.preventDefault();
        setMonth(clamp(next, 0, last));
    };
    const toggle = (g: Group) => setGroups((cur) => (cur.includes(g) ? cur.filter((o) => o !== g) : [...cur, g]));
    const floorX = Math.max(M.l, x(Date.UTC(2025, 6, 10)));

    return <div className="mt-prices">
        <div className="mt-controls">
            <span className="mt-seg" role="group" aria-label="Series">
                {PRICE_GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={groups.includes(g.id)}
                    className={groups.includes(g.id) ? "is-on" : undefined} onClick={() => toggle(g.id)}>
                    <i style={{ background: g.color }} aria-hidden="true" />{g.label}
                </button>)}
            </span>
            <Segments label="Years" options={ZOOMS.map((z) => ({ id: z.from, label: z.label }))} value={from}
                onPick={(id) => { setFrom(id); setMonth(null); }} />
            <Segments label="Scale" options={[{ id: "log", label: "Log" }, { id: "linear", label: "Linear" }]} value={scale} onPick={setScale} />
        </div>
        <div ref={ref} className="mt-plot" role="slider" tabIndex={0} aria-label="Month to read prices for"
            aria-valuemin={0} aria-valuemax={last} aria-valuenow={month ?? last}
            aria-valuetext={readoutText(read, rows)}
            onPointerMove={(e) => { if (e.pointerType === "mouse") pick(e); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setMonth(null); }}
            onPointerUp={pick} onBlur={() => setMonth(null)} onKeyDown={onKey}>
            <svg className="mt-chart" width={width} height={H} viewBox={`0 0 ${width} ${H}`} role="img"
                aria-label={`Prices in US$ per kg, ${from} to 2026, ${scale} scale: ${shown.map(({ s }) => s.label).join(", ") || "no series"}`}>
                <clipPath id={clip}><rect x={M.l} y={0} width={width - M.l - M.r} height={bottom + 4} /></clipPath>
                {yTicks.map((v) => <g key={v} className={`mt-grid${log && !/^10*$/.test(String(v)) ? " is-minor" : ""}`}>
                    <line x1={M.l} x2={width - M.r} y1={y(v)} y2={y(v)} />
                    <text x={M.l - 6} y={y(v) + 4} textAnchor="end">${v.toLocaleString("en-US")}</text>
                </g>)}
                {years.map((yr, i) => <g key={yr} className="mt-grid is-minor">
                    <line x1={x(Date.UTC(yr, 0, 1))} x2={x(Date.UTC(yr, 0, 1))} y1={M.t} y2={bottom} />
                    {i % yearStep === 0 ? <text x={x(Date.UTC(yr, 6, 1))} y={bottom + 14} textAnchor="middle">{yr}</text> : null}
                </g>)}
                {floored
                    ? <g className="mt-floor">
                        <line x1={floorX} x2={width - M.r} y1={y(NDPR_PRICE_FLOOR.value)} y2={y(NDPR_PRICE_FLOOR.value)} />
                        {phone ? null : <text x={floorX - 4} y={y(NDPR_PRICE_FLOOR.value) - 5} textAnchor="end">US floor $110</text>}
                    </g>
                    : null}
                <g clipPath={`url(#${clip})`}>
                    {shown.map(({ s, points }) => {
                        // Drawn in time order: a yearly average sits mid-year, before a year-end price.
                        const pts = points.map((p) => ({ p, cx: x(when(p)), cy: y(p.value.value) })).sort((a, b) => a.cx - b.cx);
                        const d = pts.map((q, i) => `${i ? "L" : "M"}${q.cx.toFixed(1)},${q.cy.toFixed(1)}`).join("");
                        return <g key={s.id} className={`mt-series mt-market-${s.market}`} data-series={s.id} style={{ color: colorOf(s.element) }}>
                            {pts.length > 1 ? <path d={d} pathLength={s.market === "cn-domestic" ? undefined : 1} /> : null}
                            {pts.map(({ p, cx, cy }) => <circle key={p.date} cx={cx} cy={cy} r={p.basis === "monthly-average" ? 1.5 : pts.length > 1 ? 2.5 : 3.5}>
                                <title>{describe(s, p)}</title>
                            </circle>)}
                        </g>;
                    })}
                </g>
                {ends.map((e, i) => <g key={e.id} className="mt-end" style={{ color: e.color }}>
                    <path d={`M${Math.max(M.l, e.cx) + 4},${e.cy}L${width - M.r + 2},${endY[i]}`} />
                    <text x={width - M.r + 5} y={(endY[i] ?? 0) + 4}>{e.label}</text>
                </g>)}
                {link.at !== null && inRange(link.at)
                    ? <g className="mt-cursor"><line x1={x(link.at)} x2={x(link.at)} y1={M.t} y2={bottom} /></g>
                    : null}
                {cursor ? <line className="mt-guide" x1={cursor.x} x2={cursor.x} y1={M.t} y2={bottom} /> : null}
                {pins.map(({ e, i, t }, k) => <g key={e.id} className={`mt-pin${link.event === e.id ? " is-hit" : ""}`} transform={`translate(${pinX[k]},${bottom})`}>
                    <line x1={Math.max(M.l + 4, x(t)) - (pinX[k] ?? 0)} y1={18} y2={24} />
                    <text y={35} textAnchor="middle">{i + 1}</text>
                    <title>{`${e.date}: ${e.title}`}</title>
                </g>)}
            </svg>
            {cursor ? <PriceReadout title={monthText(read)} rows={rows} x={cursor.x} width={width} /> : null}
        </div>
        <p className="mt-note">Solid: export (FOB China) or LME. Dashed: China domestic. Cobalt is monthly from April 2021. Rare earths are USGS yearly averages, plus a few 2026 SMM metal readings.</p>
        <details className="mt-events" open={link.event !== null && METAL_EVENTS.some((e) => e.id === link.event)}>
            <summary>Events ({METAL_EVENTS.length})</summary>
            <ol>
                {METAL_EVENTS.map((e) => <li key={e.id} className={link.event === e.id ? "is-hit" : undefined}>
                    <span className="mt-ev-date">{e.date}</span>
                    <b>{e.measureId ? <a href={`/policy#measure=${e.measureId}`}>{e.title}</a> : e.title}</b>
                    <span>{e.detail}<FootnoteRef sources={e.sources} asOf={e.date} confidence="reported" /></span>
                </li>)}
            </ol>
        </details>
        <Spreads />
    </div>;
}

// China domestic against export on the same day.
function Spreads() {
    const rows = priceSpreads();
    return <figure className="mt-spread">
        <figcaption>Outside China pays more</figcaption>
        <ul>
            {rows.map((r) => <li key={r.label} data-element={r.element}>
                <span className="mt-spread-name">{r.label}</span>
                <span className="mt-spread-bars" aria-hidden="true">
                    <span className="mt-spread-cn" style={{ width: `${(r.domestic.value / r.export.value) * 100}%` }} />
                    <span className="mt-spread-ex" />
                </span>
                <span className="mt-spread-num"><SourcedValue value={r.domestic} format={usd} /> → <SourcedValue value={r.export} format={usd} /></span>
                <b className="mt-spread-pct" aria-label={`${percent(r.premium.value)} more outside China`}>+{percent(r.premium.value)}</b>
            </li>)}
        </ul>
    </figure>;
}
