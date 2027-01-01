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

// Named by gearing, which is what people look for: every priced QDD and
// integrated joint is planetary (a test keeps gearless ones out). The
// DM-J10010-2EC is taken to be, like its sibling the DM-J10010L-2EC.
export const TYPE_NAME: Record<CategorySlug, string> = {
    qdd_proprioceptive: "Planetary QDDs",
    integrated_joint: "Planetary joints",
    smart_servo: "Smart servos",
    harmonic_precision: "Harmonic drives",
    frameless_driver: "Frameless and torque motors",
    driver_board: "Driver boards",
    linear_actuator: "Linear actuators",
    cycloidal_premium: "Cycloidal drives",
};

// What a type is, in a few plain words.
export const TYPE_GLOSS: Record<CategorySlug, string> = {
    qdd_proprioceptive: "For legs: low gearing, easy to push back",
    integrated_joint: "Motor, planetary gears and electronics in one",
    smart_servo: "Small, for hobby and research arms",
    harmonic_precision: "Very precise gearing",
    frameless_driver: "Motors without gears or electronics, for a custom build",
    driver_board: "Electronics that run a separate motor",
    linear_actuator: "Push and pull in a straight line",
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
    const [same, up, down] = [v.same.length, v.up.length, v.down.length];
    const who = Math.max(same, up, down) === v.known ? "All" : "Most";
    // "Most" only for more than half.
    if (same === v.known) return "No price has moved.";
    if (same * 2 > v.known) return "Most prices have not moved.";
    if (same * 2 === v.known) return "Half of the prices have not moved.";
    if (same > Math.max(up, down)) return "The largest group of prices has not moved.";
    if (Math.max(up, down) * 2 <= v.known) return "Prices moved both ways.";
    return `${who} prices went ${up > down ? "up" : "down"}.`;
}

// "eight cost the same, five cost more and three cost less"; empty groups are
// left out.
function groupWords(v: Verdict): string {
    const makers = makersOf(v.up);
    const from =
        v.up.length > 1 && makers.length === 1 ? `, all from ${makers[0]}` : "";
    const parts = [
        { n: v.same.length, says: "cost the same" },
        { n: v.up.length, says: `cost more${from}` },
        { n: v.down.length, says: "cost less" },
    ]
        .filter((g) => g.n > 0)
        .map((g) => `${g.n === v.known ? "all" : word(g.n)} ${g.says}`);
    const last = parts.pop() ?? "";
    if (!parts.length) return last;
    return `${parts.join(", ")}${parts.length > 1 || from ? "," : ""} and ${last}`;
}

export function verdictText(v: Verdict): Finding {
    if (v.known === 0)
        return { lead: "Too early to say if prices are moving.", rest: "" };
    const lead = verdictLead(v);
    if (v.known === 1) {
        const by = v.up.length ? "more" : "less";
        return {
            lead,
            rest: v.same.length
                ? "It has not moved."
                : `It costs ${by} than at its first price.`,
        };
    }
    return {
        lead,
        rest: `Of ${v.known} actuators with a year or more of prices, ${groupWords(v)}.`,
    };
}

// "The GO-M8010-6 costs 26% less than in Oct 2023."
function oneModel(name: string, c: PriceChange): string {
    const by =
        c.change === 0
            ? "the same as"
            : `${percent(c.change)} ${c.change > 0 ? "more" : "less"} than`;
    return `The ${name} costs ${by} in ${monthYear(c.from.date)}.`;
}

// The finding for one type, over the models in its list.
export function typeFinding(t: TypeRow): Finding {
    const v = verdictOf(t.rows);
    const { lead, rest } = verdictText(v);
    if (v.known === 0)
        return { lead, rest: "No model here has a year of comparable prices yet." };
    const only = t.rows.find((r) => r.all);
    if (v.known === 1 && only?.all)
        return { lead, rest: oneModel(only.name, only.all) };
    const start = t.index[0];
    if (t.change === null || !start) return { lead, rest };
    const by =
        t.change === 0
            ? "No change"
            : `${t.change > 0 ? "Up" : "Down"} ${percent(t.change)}`;
    return { lead: `${by} on average since ${monthOf(start.t)}.`, rest };
}
