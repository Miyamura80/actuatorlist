import { useState } from "react";
import { ActuatorLogo } from "../../../components/logos/ActuatorLogo";
import { type Change, type Row, makersOf, movers } from "./calc";
import { TYPE, monthYear, usd } from "./format";
import { ChangeTip, Chip, Delta, type Open, Shell, swatch, useOpenActuator } from "./shared";

const PERIODS = [
    ["all", "All time", "since we first saw them"],
    [5, "5 years", "in 5 years"],
    [3, "3 years", "in 3 years"],
    [1, "1 year", "in the past year"],
] as const;

// Before and after as two bars. `scale` is the dearer price of the pair
// against the largest move shown, so every pair starts from the same length.
function Pair({ row, move, scale, onOpen }: { row: Row; move: Change; scale: number; onOpen: Open }) {
    const after = 1 + move.change;
    const bar = (v: number, date: string, share: number, cls: string) => (
        <span className={`pv-bar-row ${cls}`}>
            <time>{monthYear(date)}</time>
            <span className="pv-track">
                <i style={{ width: `${(share / scale) * 100}%` }} />
                <b>{usd(v)}</b>
            </span>
        </span>
    );
    return (
        <li>
            <button type="button" className="pv-pair" style={swatch(row.category)} onClick={() => onOpen(row.id)}>
                <span className="pv-pair-name">
                    <ActuatorLogo id={row.id} size={24} />
                    <span>
                        {row.name}
                        <small className="pv-type">{TYPE[row.category].name}</small>
                    </span>
                    <Delta change={move.change} />
                </span>
                {bar(move.from.priceUsd, move.from.date, 1, "is-before")}
                {bar(move.to.priceUsd, move.to.date, after, "is-after")}
            </button>
        </li>
    );
}

// Design 3: what rose and what fell, before and after.
export function Movers({ menuOpen }: { menuOpen: boolean }) {
    const [id, setId] = useOpenActuator();
    const [period, setPeriod] = useState<(typeof PERIODS)[number][0]>("all");
    const m = movers(period);
    const words = PERIODS.find(([p]) => p === period)?.[2] ?? "";
    const scale = Math.max(1, ...m.up.map((x) => 1 + x.move.change));
    const known = m.up.length + m.down.length + m.same.length;
    const side = (title: string, list: typeof m.up) => {
        const makers = makersOf(list.map((x) => x.row.id));
        return (
            <section aria-label={title}>
                <h2>
                    <b>{list.length}</b> {title}
                    {list.length > 1 && makers.length === 1 && <small>all {makers[0]}</small>}
                </h2>
                {list.length ? (
                    <ul>
                        {list.map((x) => (
                            <Pair key={x.row.id} {...x} scale={scale} onOpen={setId} />
                        ))}
                    </ul>
                ) : (
                    <p className="pv-empty">None {words}.</p>
                )}
            </section>
        );
    };
    return (
        <Shell
            design={3}
            menuOpen={menuOpen}
            title="Which actuators changed price?"
            openId={id}
            onClose={() => setId(null)}
            answer={
                <p aria-live="polite">
                    <b>
                        {m.up.length + m.down.length} of the {known} we can compare changed price {words}.
                    </b>{" "}
                    <ChangeTip />
                </p>
            }
        >
            <div className="tr-toggle pv-periods" role="group" aria-label="Period">
                {PERIODS.map(([p, label]) => (
                    <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}>
                        {label}
                    </button>
                ))}
            </div>
            <div className="pv-sides">
                {side("cost less", m.down)}
                {side("cost more", m.up)}
            </div>
            {m.same.length > 0 && (
                <section className="pv-rest">
                    <h2>
                        <b>{m.same.length}</b> same price
                    </h2>
                    <div className="pv-chips">
                        {m.same.map((r) => (
                            <Chip key={r.id} row={r} onOpen={setId} />
                        ))}
                    </div>
                </section>
            )}
            <section className="pv-rest">
                <h2>
                    <b>{m.unknown.length}</b> with no older price we can compare
                </h2>
                <div className="pv-chips">
                    {m.unknown.map((r) => (
                        <Chip key={r.id} row={r} onOpen={setId} dim />
                    ))}
                </div>
            </section>
        </Shell>
    );
}
