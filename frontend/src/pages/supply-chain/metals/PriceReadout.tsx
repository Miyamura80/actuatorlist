import { PRICE_SERIES, type PriceAt, type PriceSeries, priceAt } from "../../../../../src/supply-chain/metals/prices";
import { type Group, colorOf } from "./price-groups";

// The box beside the price chart's cursor: every shown metal in one month.

export interface ReadRow {
    s: PriceSeries;
    at: PriceAt;
}

const TIP_W = 208;

export const monthText = (month: string) =>
    new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

// What each shown metal cost in a month, dearest first. A price from an
// earlier period only stands in when the metal has no reading of its own, and
// then it is the newest one, in every market that has it.
export function rowsAt(month: string, groups: readonly Group[]): ReadRow[] {
    const all = PRICE_SERIES.filter((s) => groups.includes(s.element)).flatMap((s) => {
        const at = priceAt(s.id, month);
        return at ? [{ s, at }] : [];
    });
    return groups
        .flatMap((g) => {
            const own = all.filter((r) => r.s.element === g);
            const live = own.filter((r) => !r.at.carried);
            if (live.length) return live;
            const newest = own.map((r) => r.at.date).sort().at(-1);
            return own.filter((r) => r.at.date === newest);
        })
        .sort((a, b) => b.at.value.value - a.at.value.value);
}

const price = (v: number) => {
    const digits = v < 100 && !Number.isInteger(v) ? 2 : 0;
    return `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

// The period a price speaks for, when that is not the month itself.
function period({ at, month }: { at: PriceAt; month: string }): string {
    if (at.basis === "annual-average") return `${at.date} avg`;
    return at.carried ? monthText(at.date.slice(0, 7)) : at.date.slice(0, 7) === month ? "" : at.date;
}

const nameOf = (s: PriceSeries) => `${s.label}${s.market === "cn-domestic" ? ", China" : ""}`;

export const readoutText = (month: string, rows: readonly ReadRow[]) =>
    `${monthText(month)}: ${rows.map((r) => [nameOf(r.s), price(r.at.value.value), period({ at: r.at, month })].filter(Boolean).join(" ")).join(", ") || "no prices"}`;

export function PriceReadout({ title, rows, x, width }: { title: string; rows: readonly ReadRow[]; x: number; width: number }) {
    const left = x > width / 2 ? x - TIP_W - 12 : x + 12;
    return <div className="mt-read" style={{ left: Math.max(0, Math.min(left, width - TIP_W)), width: TIP_W }} aria-hidden="true">
        <b>{title}</b>
        {rows.map(({ s, at }) => <span key={s.id} data-row={s.id}>
            <i style={{ background: colorOf(s.element) }} />
            <span>{nameOf(s)}<small>{period({ at, month: at.month })}</small></span>
            <span className="mt-read-usd">{price(at.value.value)}</span>
        </span>)}
    </div>;
}
