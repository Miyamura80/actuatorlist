import { VERDICT, makersOf } from "./calc";

const NUMBER = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => NUMBER[n] ?? String(n);

export interface Verdict {
    known: number;
    up: string[];
    down: string[];
    same: string[];
}

// The finding in one or two sentences, whatever the data says.
export function verdictText(v: Verdict = VERDICT): { lead: string; rest: string } {
    if (v.known === 0) return { lead: "Too early to say if prices are moving.", rest: "" };
    const max = Math.max(v.same.length, v.up.length, v.down.length);
    const share = max === v.known ? "All" : "Most";
    const what = max === v.same.length ? "have not moved" : max === v.up.length ? "went up" : "went down";
    // "Most" only for more than half.
    const lead = max * 2 > v.known ? `${share} prices ${what}.` : "Prices moved both ways.";
    const makers = makersOf(v.up);
    const allOne = v.up.length > 1 && makers.length === 1 ? `, all from ${makers[0]}` : "";
    const rest = `Of ${v.known} actuators with a year or more of prices, ${word(v.same.length)} cost the same, ${word(v.up.length)} cost more${allOne}, and ${word(v.down.length)} cost less.`;
    return { lead, rest };
}
