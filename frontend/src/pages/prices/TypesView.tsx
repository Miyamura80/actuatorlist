import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { type CategorySlug, getActuator } from "../../../../src/catalog";
import { type IndexPoint, PRICES_NOW, TYPE_GLOSS, TYPE_NAME, type TypeRow, dollars, monthOf, priceBoard } from "../../../../src/prices";
import { ActuatorThumb } from "../../components/ActuatorThumb";
import { clickThrough, isPlainClick } from "../../lib/click";
import { useWidth } from "./chart";
import { pricesHref } from "./location";
import { Delta, swatch } from "./parts";

const H = 84;

// Every row shares the calendar and one vertical scale, so equal steepness is
// an equal change.
interface Scale {
    from: number;
    lo: number;
    hi: number;
}

function scaleOf(types: readonly TypeRow[]): Scale {
    const points = types.flatMap((t) => t.index);
    const vs = [100, ...points.map((p) => p.v)];
    return { from: Math.floor(Math.min(PRICES_NOW, ...points.map((p) => p.t))), lo: Math.min(...vs), hi: Math.max(...vs) };
}

// What $100 of this type bought at the start costs each month. Move over it,
// tap it, or focus it and use the arrow keys, to read a month.
function TypeLine({ row, scale }: { row: TypeRow; scale: Scale }) {
    const [ref, width] = useWidth(480);
    const [i, setI] = useState<number | null>(null);
    // A tap reads the line; a mouse reads by hovering, so its click opens the row.
    const touched = useRef(false);
    const pts = row.index;
    const last = pts.length - 1;
    const x = (p: IndexPoint) => 5 + ((p.t - scale.from) / (PRICES_NOW - scale.from)) * (width - 10);
    const y = (p: IndexPoint) => H - 26 - ((p.v - scale.lo) / (scale.hi - scale.lo || 1)) * (H - 48);
    const d = pts.map((p, n) => (n === 0 ? `M${x(p)},${y(p)}` : `H${x(p)}V${y(p)}`)).join("");
    const first = pts[0] as IndexPoint;
    const end = pts[last] as IndexPoint;
    const shown = i === null ? null : (pts[i] ?? null);
    const say = (p: IndexPoint) => `${monthOf(p.t)}: ${dollars(Math.round(p.v))}`;
    const onMove = (e: PointerEvent) => {
        const left = e.currentTarget.getBoundingClientRect().left;
        const px = e.clientX - left;
        let best = 0;
        for (const [n, p] of pts.entries()) if (Math.abs(x(p) - px) < Math.abs(x(pts[best] as IndexPoint) - px)) best = n;
        setI(best);
    };
    const onKey = (e: KeyboardEvent) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -last, End: last }[e.key];
        if (by === undefined) return;
        e.preventDefault();
        setI(Math.max(0, Math.min(last, (i ?? last) + by)));
    };
    const label = (p: IndexPoint, extra: string) => (
        <span className={`pr-tag ${extra}`} style={{ left: x(p), top: y(p) }}>
            {dollars(Math.round(p.v))}
        </span>
    );
    return (
        <div
            ref={ref}
            className="pr-line"
            style={swatch(row.category)}
            role="slider"
            tabIndex={0}
            aria-label={`${TYPE_NAME[row.category]}: what cost $100 in ${monthOf(first.t)}`}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={i ?? last}
            aria-valuetext={say(shown ?? end)}
            onPointerMove={onMove}
            onPointerDown={(e) => {
                touched.current = e.pointerType !== "mouse";
                onMove(e);
            }}
            onClick={(e) => touched.current && e.stopPropagation()}
            onPointerLeave={(e) => e.pointerType === "mouse" && setI(null)}
            onFocus={() => setI((n) => n ?? last)}
            onBlur={() => setI(null)}
            onKeyDown={onKey}
        >
            <svg width={width} height={H} aria-hidden="true">
                <path d={d} fill="none" stroke="var(--type)" strokeWidth="2" strokeLinejoin="round" />
                <circle cx={x(first)} cy={y(first)} r="4" fill="var(--type)" />
                <circle cx={x(end)} cy={y(end)} r="4" fill="var(--type)" />
                {shown && (
                    <>
                        <line x1={x(shown)} x2={x(shown)} y1="0" y2={H - 16} className="pr-hair" />
                        <circle cx={x(shown)} cy={y(shown)} r="4" fill="var(--text)" />
                    </>
                )}
            </svg>
            {/* No dollar figures on a line whose change is not claimed beside it. */}
            {!shown && row.change !== null && label(first, pts.some((p) => p.v < 99) ? "is-first is-above" : "is-first")}
            {!shown && row.change !== null && label(end, "is-last")}
            {shown && (
                <span className={`pr-read${x(shown) > width / 2 ? " is-left" : ""}`} style={{ left: x(shown) }}>
                    <b>{dollars(Math.round(shown.v))}</b> {monthOf(shown.t)}
                </span>
            )}
        </div>
    );
}

// The change in words: a percentage only when two or more actuators moved.
function TypeChange({ row }: { row: TypeRow }) {
    const first = row.index[0];
    if (!first)
        return (
            <p className="pr-change">
                <span className="pr-quiet">Too early to tell</span>
                <small>Too few comparable prices</small>
            </p>
        );
    const n = row.compared.length;
    const since = `since ${monthOf(first.t)}`;
    if (row.change === null)
        return (
            <p className="pr-change">
                <span>{row.moved.length ? "Mostly unchanged" : "Unchanged"}</span>
                <small>
                    {row.moved.length ? `${row.moved.length} of ${n} moved` : `${n} compared`} {since}
                </small>
            </p>
        );
    return (
        <p className="pr-change">
            <Delta change={row.change} />
            <small>
                {since}, {n} compared
            </small>
        </p>
    );
}

function TypeRowView({ row, scale, onPick }: { row: TypeRow; scale: Scale; onPick: (c: CategorySlug) => void }) {
    // The photo of the actuator nearest the middle price that has one, or a
    // drawing of the nearest one.
    const nearest = [...row.rows]
        .sort((a, b) => Math.abs(a.now.priceUsd - row.median) - Math.abs(b.now.priceUsd - row.median))
        .flatMap((r) => getActuator(r.id) ?? []);
    const photo = nearest.find((a) => a.image_url);
    const shown = photo ?? nearest[0];
    const lo = row.rows[0]?.now.priceUsd ?? 0;
    const hi = row.rows.at(-1)?.now.priceUsd ?? 0;
    return (
        <li className="pr-row" style={swatch(row.category)} onClick={clickThrough}>
            <span className={`pr-photo${photo ? "" : " is-drawn"}`} aria-hidden="true">
                {shown && <ActuatorThumb actuator={shown} />}
            </span>
            <div className="pr-what">
                <h2 className="pr-type">
                    <a
                        href={pricesHref(row.category)}
                        data-panel-link=""
                        data-type={row.category}
                        onClick={(e) => {
                            if (!isPlainClick(e)) return;
                            e.preventDefault();
                            onPick(row.category);
                        }}
                    >
                        {TYPE_NAME[row.category]}
                    </a>
                </h2>
                <p>{TYPE_GLOSS[row.category]}</p>
            </div>
            <p className="pr-price">
                <small className="pr-phone">Typical price now</small>
                <b>{dollars(row.median)}</b>
                <small>
                    {dollars(lo)} to {dollars(hi)}
                </small>
            </p>
            {row.index.length ? <TypeLine row={row} scale={scale} /> : <span className="pr-line-none" aria-hidden="true" />}
            <TypeChange row={row} />
            <span className="pr-go">
                {row.rows.length} models
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
            </span>
        </li>
    );
}

// The opening view: one row per actuator type; a row opens the type's list.
export function TypesView({ onPick }: { onPick: (c: CategorySlug) => void }) {
    const { types } = priceBoard();
    const scale = scaleOf(types);
    // A year that has only just begun would print past the end of the chart.
    const years = Array.from({ length: Math.floor(PRICES_NOW - 0.3) - scale.from + 1 }, (_, i) => scale.from + i);
    return (
        <>
            <div className="pr-rows-head" aria-hidden="true">
                <span>Actuator type</span>
                <span>Typical price now</span>
                <span>What a $100 price became</span>
                <span>Change</span>
            </div>
            <ul className="pr-rows">
                {types.map((row) => (
                    <TypeRowView key={row.category} row={row} scale={scale} onPick={onPick} />
                ))}
            </ul>
            <div className="pr-calendar" aria-hidden="true">
                <span>
                    {years.map((y) => (
                        <i key={y} style={{ left: `${((y - scale.from) / (PRICES_NOW - scale.from)) * 100}%` }}>
                            {y}
                        </i>
                    ))}
                </span>
            </div>
        </>
    );
}
