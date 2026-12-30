import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { getActuator } from "../../../../../src/catalog";
import { ActuatorThumb } from "../../../components/ActuatorThumb";
import { useWidth } from "../chart";
import { type IndexPoint, NOW, TYPES, type TypeRow } from "./calc";
import { TYPE, monthOf, usd } from "./format";
import { ChangeTip, Chip, Delta, type Open, Shell, swatch, useOpenActuator } from "./shared";
import { verdictText } from "./verdict";

const H = 84;
const FROM = Math.floor(Math.min(NOW, ...TYPES.flatMap((t) => t.index.map((p) => p.t))));
const SPAN = NOW - FROM;
// One vertical scale for every row, so equal steepness is an equal change.
const ALL = [100, ...TYPES.flatMap((t) => t.index.map((p) => p.v))];
const LO = Math.min(...ALL);
const HI = Math.max(...ALL);

const at = (t: number) => ((t - FROM) / SPAN) * 100;

// What $100 of this type bought at the start costs each month. Move over it,
// or focus it and use the arrow keys, to read a month.
function TypeLine({ row }: { row: TypeRow }) {
    const [ref, width] = useWidth(480);
    const [i, setI] = useState<number | null>(null);
    const pts = row.index;
    const last = pts.length - 1;
    const x = (p: IndexPoint) => 5 + ((p.t - FROM) / SPAN) * (width - 10);
    const y = (p: IndexPoint) => H - 26 - ((p.v - LO) / (HI - LO || 1)) * (H - 48);
    const d = pts.map((p, n) => (n === 0 ? `M${x(p)},${y(p)}` : `H${x(p)}V${y(p)}`)).join("");
    const first = pts[0] as IndexPoint;
    const end = pts[last] as IndexPoint;
    const shown = i === null ? null : (pts[i] ?? null);
    const say = (p: IndexPoint) => `${monthOf(p.t)}: ${usd(Math.round(p.v))}`;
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
        <span className={`pv-tag ${extra}`} style={{ left: x(p), top: y(p) }}>
            {usd(Math.round(p.v))}
        </span>
    );
    return (
        <div
            ref={ref}
            className="pv-line"
            style={swatch(row.category)}
            role="slider"
            tabIndex={0}
            aria-label={`${TYPE[row.category].name}: what cost $100 in ${monthOf(first.t)}`}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={i ?? last}
            aria-valuetext={say(shown ?? end)}
            onPointerMove={onMove}
            onPointerDown={onMove}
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
                        <line x1={x(shown)} x2={x(shown)} y1="0" y2={H - 16} className="pv-hair" />
                        <circle cx={x(shown)} cy={y(shown)} r="4" fill="var(--text)" />
                    </>
                )}
            </svg>
            {/* No dollar figures on a line whose change is not claimed beside it. */}
            {!shown && row.change !== null && label(first, pts.some((p) => p.v < 99) ? "is-first is-above" : "is-first")}
            {!shown && row.change !== null && label(end, "is-last")}
            {shown && (
                <span className={`pv-read${x(shown) > width / 2 ? " is-left" : ""}`} style={{ left: x(shown) }}>
                    <b>{usd(Math.round(shown.v))}</b> {monthOf(shown.t)}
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
            <p className="pv-change">
                <span className="pv-quiet">Too early to tell</span>
                <small>Too few comparable prices</small>
            </p>
        );
    const n = row.compared.length;
    const since = `since ${monthOf(first.t)}`;
    if (row.change === null)
        return (
            <p className="pv-change">
                <span>{row.moved.length ? "Mostly unchanged" : "Unchanged"}</span>
                <small>
                    {row.moved.length ? `${row.moved.length} of ${n} moved` : `${n} compared`} {since}
                </small>
            </p>
        );
    return (
        <p className="pv-change">
            <Delta change={row.change} />
            <small>
                {since}, {n} compared
            </small>
        </p>
    );
}

function TypeRowView({ row, onOpen }: { row: TypeRow; onOpen: Open }) {
    const [open, setOpen] = useState(false);
    const meta = TYPE[row.category];
    // The photo of the actuator nearest the middle price that has one.
    const photo = [...row.rows]
        .sort((a, b) => Math.abs(a.now.priceUsd - row.median) - Math.abs(b.now.priceUsd - row.median))
        .map((r) => getActuator(r.id))
        .find((a) => a?.image_url);
    const lo = row.rows[0]?.now.priceUsd ?? 0;
    const hi = row.rows.at(-1)?.now.priceUsd ?? 0;
    const listId = `pv-list-${row.category}`;
    return (
        <li className="pv-row" style={swatch(row.category)}>
            <span className="pv-photo" aria-hidden="true">
                {photo && <ActuatorThumb actuator={photo} />}
            </span>
            <div className="pv-what">
                <h2 className="pv-type">{meta.name}</h2>
                <p>{meta.gloss}</p>
            </div>
            <p className="pv-price">
                <small className="pv-phone">Typical price now</small>
                <b>{usd(row.median)}</b>
                <small>
                    {usd(lo)} to {usd(hi)}
                </small>
            </p>
            {row.index.length ? <TypeLine row={row} /> : <span className="pv-line-none" aria-hidden="true" />}
            <TypeChange row={row} />
            <button type="button" className="pv-expand" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
                {row.rows.length}
                <span className="pv-sr"> {meta.name}</span>
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
            </button>
            <div className="pv-chips" id={listId} hidden={!open}>
                {open &&
                    row.rows.map((r) => (
                        <Chip key={r.id} row={r} onOpen={onOpen}>
                            {r.all && <Delta change={r.all.change} />}
                        </Chip>
                    ))}
            </div>
        </li>
    );
}

// Design 1: the finding in words, then one line per actuator type.
export function AnswerFirst({ menuOpen }: { menuOpen: boolean }) {
    const [id, setId] = useOpenActuator();
    const v = verdictText();
    const years = Array.from({ length: Math.floor(NOW) - FROM + 1 }, (_, i) => FROM + i);
    return (
        <Shell
            design={1}
            menuOpen={menuOpen}
            title="Are robot actuators getting cheaper?"
            openId={id}
            onClose={() => setId(null)}
            answer={
                <p>
                    <b>{v.lead}</b> {v.rest}{" "}
                    <ChangeTip>
                        <span>The typical price is the middle one of each type. Its line averages the moves of the actuators we can compare.</span>
                    </ChangeTip>
                </p>
            }
        >
            <div className="pv-rows-head" aria-hidden="true">
                <span>Actuator type</span>
                <span>Typical price now</span>
                <span>What a $100 price became</span>
                <span>Change</span>
            </div>
            <ul className="pv-rows">
                {TYPES.map((row) => (
                    <TypeRowView key={row.category} row={row} onOpen={setId} />
                ))}
            </ul>
            <div className="pv-years" aria-hidden="true">
                <span>
                    {years.map((y) => (
                        <i key={y} style={{ left: `${at(y)}%` }}>
                            {y}
                        </i>
                    ))}
                </span>
            </div>
        </Shell>
    );
}

