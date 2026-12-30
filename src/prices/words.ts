import type { CategorySlug } from "../catalog";
import { type TypeRow, type Verdict, makersOf, verdictOf } from "./board";
import type { PriceChange } from "./changes";

// How /prices and its markdown twin put the numbers in words, so both always
// say the same. Every sentence is computed.

const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];
const NUMBERS = [
    "none",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
];

export const TYPE_NAME: Record<CategorySlug, string> = {
    qdd_proprioceptive: "Leg motors (QDD)",
    integrated_joint: "Integrated joints",
    smart_servo: "Smart servos",
    harmonic_precision: "Harmonic drives",
    frameless_driver: "Motor kits and drivers",
    cycloidal_premium: "Cycloidal drives",
};

// What a type is, in a few plain words.
export const TYPE_GLOSS: Record<CategorySlug, string> = {
    qdd_proprioceptive: "Low gearing, easy to push back",
    integrated_joint: "Motor, gears and electronics in one",
    smart_servo: "Small, for hobby and research arms",
    harmonic_precision: "Very precise gearing",
    frameless_driver: "Parts for a custom build",
    cycloidal_premium: "Built for heavy loads and shocks",
};

// "$27.49", "$310", "$3,542": cents only below $100, and only when there are any.
export function dollars(v: number): string {
    if (v >= 100 || Number.isInteger(v))
        return `$${Math.round(v).toLocaleString("en-US")}`;
    return `$${v.toFixed(2)}`;
}

// "35%" or, below one percent, "<1%"; the direction is said beside it.
export function percent(change: number): string {
    const p = Math.abs(change) * 100;
    return p > 0 && p < 1 ? "<1%" : `${Math.round(p)}%`;
}

// "2025-07-15" or "2025-07" as "Jul 2025".
export function monthYear(date: string): string {
    const [y, m] = date.split("-").map(Number);
    return m ? `${MONTHS[m - 1]} ${y}` : String(y);
}

// A fractional year as "Jul 2025".
export function monthOf(t: number): string {
    const y = Math.floor(t);
    return `${MONTHS[Math.min(11, Math.floor((t - y) * 12))]} ${y}`;
}

export function changeWords(c: PriceChange): string {
    const since = monthYear(c.from.date);
    if (c.change === 0) return `Same price since ${since}.`;
    return `${c.change > 0 ? "Up" : "Down"} ${percent(c.change)} since ${since}, when it was ${dollars(c.from.priceUsd)}.`;
}

const word = (n: number) => NUMBERS[n] ?? String(n);

export interface Finding {
    // The finding in a few words, then what it rests on.
    lead: string;
    rest: string;
}

function verdictLead(v: Verdict): string {
    // One product says nothing about the rest of its list.
    if (v.known === 1) return "Only one price can be compared so far.";
    const max = Math.max(v.same.length, v.up.length, v.down.length);
    // "Most" only for more than half.
    if (max * 2 <= v.known) return "Prices moved both ways.";
    const who = max === v.known ? "All" : "Most";
    if (max === v.same.length) return `${who} prices have not moved.`;
    return `${who} prices went ${max === v.up.length ? "up" : "down"}.`;
}

export function verdictText(v: Verdict): Finding {
    if (v.known === 0)
        return { lead: "Too early to say if prices are moving.", rest: "" };
    const makers = makersOf(v.up);
    const allOne =
        v.up.length > 1 && makers.length === 1 ? `, all from ${makers[0]}` : "";
    return {
        lead: verdictLead(v),
        rest: `Of ${v.known} ${v.known === 1 ? "actuator" : "actuators"} with a year or more of prices, ${word(v.same.length)} cost the same, ${word(v.up.length)} cost more${allOne}, and ${word(v.down.length)} cost less.`,
    };
}

// The finding for one type, over the models in its list.
export function typeFinding(t: TypeRow): Finding {
    const v = verdictOf(t.rows);
    const { lead, rest } = verdictText(v);
    if (v.known === 0)
        return { lead, rest: "No model here has a year of comparable prices yet." };
    const start = t.index[0];
    if (t.change === null || !start) return { lead, rest };
    const by =
        t.change === 0
            ? "No change"
            : `${t.change > 0 ? "Up" : "Down"} ${percent(t.change)}`;
    return { lead: `${by} on average since ${monthOf(start.t)}.`, rest };
}
