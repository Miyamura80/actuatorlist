import { useState } from "react";
import type { CategorySlug } from "../../../../../src/catalog";
import { ROWS, type Row, TYPES } from "./calc";
import { TYPE, usd } from "./format";
import { ChangeTip, Chip, Delta, Shell, TorqueTip, swatch, useOpenActuator } from "./shared";

// Upper price of each column; each holds a similar share of the actuators.
const TOPS = [50, 150, 250, 500, 1000, Number.POSITIVE_INFINITY];
const START = 250;

export interface Column {
    lo: number;
    hi: number;
    rows: Row[];
}

// Price columns, cheapest first; an actuator at the limit fits the budget, so it goes in the lower one.
export function columns(rows: readonly Row[]): Column[] {
    return TOPS.map((hi, i) => {
        const lo = TOPS[i - 1] ?? 0;
        return { lo, hi, rows: rows.filter((r) => r.now.priceUsd > lo && r.now.priceUsd <= hi) };
    });
}

// The most peak torque within a budget; null when nothing with a known torque fits.
export function strongest(rows: readonly Row[], budget: number): Row | null {
    return rows.filter((r) => r.now.priceUsd <= budget && r.torqueNm).reduce<Row | null>((best, r) => ((r.torqueNm ?? 0) > (best?.torqueNm ?? 0) ? r : best), null);
}

const label = (c: Column) => (c.lo === 0 ? `Up to ${usd(c.hi)}` : c.hi === Number.POSITIVE_INFINITY ? `Over ${usd(c.lo)}` : `${usd(c.lo)} to ${usd(c.hi)}`);

// The slider steps evenly through the columns, so $20 and $2,000 both have room.
const MAX = Math.ceil((ROWS.at(-1)?.now.priceUsd ?? 1000) / 100) * 100;
const STOPS = [0, ...TOPS.slice(0, -1), MAX];
export function toBudget(position: number): number {
    const i = Math.min(STOPS.length - 2, Math.floor(position));
    const lo = STOPS[i] as number;
    const hi = STOPS[i + 1] as number;
    const v = lo + (position - i) * (hi - lo);
    return v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
}
export function toPosition(budget: number): number {
    const b = Math.max(0, Math.min(MAX, budget));
    const i = Math.max(0, STOPS.findIndex((s) => s >= b) - 1);
    const lo = STOPS[i] as number;
    const hi = STOPS[i + 1] as number;
    return i + (b - lo) / (hi - lo);
}

// Design 4: every actuator in its price column, and what a budget covers.
export function Budget({ menuOpen }: { menuOpen: boolean }) {
    const [id, setId] = useOpenActuator();
    const [budget, setBudget] = useState(START);
    const [text, setText] = useState(String(START));
    const [type, setType] = useState<CategorySlug | null>(null);
    const inType = ROWS.filter((r) => !type || r.category === type);
    const fits = inType.filter((r) => r.now.priceUsd <= budget);
    const best = strongest(inType, budget);
    const set = (v: number) => {
        setBudget(v);
        setText(String(v));
    };
    const position = toPosition(budget);
    return (
        <Shell
            design={4}
            menuOpen={menuOpen}
            title="What does an actuator cost?"
            openId={id}
            onClose={() => setId(null)}
            answer={
                <p aria-live="polite">
                    <b>
                        {usd(budget)} covers {fits.length} of {inType.length}
                        {type ? ` ${TYPE[type].name.toLowerCase().replace("(qdd)", "(QDD)")}` : " actuators"}.
                    </b>{" "}
                    {best && (
                        <>
                            Strongest:{" "}
                            <button type="button" className="pv-link" onClick={() => setId(best.id)}>
                                {best.name}
                            </button>
                            , {best.torqueNm} N·m for {usd(best.now.priceUsd)}. <TorqueTip />
                        </>
                    )}
                </p>
            }
        >
            <div className="pv-budget">
                <label htmlFor="pv-budget-n">Your budget for one</label>
                <span className="pv-money">
                    $
                    <input
                        id="pv-budget-n"
                        type="text"
                        inputMode="numeric"
                        value={text}
                        onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, "").slice(0, 6);
                            setText(clean);
                            if (clean) setBudget(Number(clean));
                        }}
                        onBlur={() => setText(String(budget))}
                    />
                </span>
                <input
                    type="range"
                    min={0}
                    max={STOPS.length - 1}
                    step={0.02}
                    value={position}
                    aria-label="Budget"
                    aria-valuetext={usd(budget)}
                    onChange={(e) => set(toBudget(Number(e.target.value)))}
                />
            </div>
            <ul className="pv-types" aria-label="Actuator types">
                {TYPES.map((t) => (
                    <li key={t.category}>
                        <button type="button" className="pv-type" style={swatch(t.category)} aria-pressed={type === t.category} onClick={() => setType(type === t.category ? null : t.category)}>
                            {TYPE[t.category].name} <span>{t.rows.length}</span>
                        </button>
                    </li>
                ))}
                <li className="pv-arrow-key">
                    <span aria-hidden="true">▲▼</span> change <ChangeTip />
                </li>
            </ul>
            <div className="pv-columns">
                {columns(inType).map((c) => (
                    <section key={c.hi} aria-label={`${label(c)}: ${c.rows.length}`}>
                        <h2>
                            {label(c)} <span>{c.rows.length}</span>
                        </h2>
                        {/* Grouped by type, cheapest first inside each. */}
                        {TYPES.flatMap((t) => c.rows.filter((r) => r.category === t.category)).map((r) => (
                            <Chip key={r.id} row={r} onOpen={setId} dim={r.now.priceUsd > budget}>
                                {r.all && r.all.change !== 0 && <Delta change={r.all.change} />}
                            </Chip>
                        ))}
                    </section>
                ))}
            </div>
        </Shell>
    );
}
