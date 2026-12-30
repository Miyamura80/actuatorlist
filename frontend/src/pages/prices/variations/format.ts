import type { CategorySlug } from "../../../../../src/catalog";

// "$27.49", "$310", "$3,542": cents only below $100, and only when there are any.
export function usd(v: number): string {
    if (v >= 100 || Number.isInteger(v)) return `$${Math.round(v).toLocaleString("en-US")}`;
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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A fractional year as "Jul 2025".
export function monthOf(t: number): string {
    const y = Math.floor(t);
    return `${MONTHS[Math.min(11, Math.floor((t - y) * 12))]} ${y}`;
}

export interface TypeMeta {
    name: string;
    // What it is, in a few plain words.
    gloss: string;
    // The class colours of the current /prices page.
    color: string;
}

export const TYPE: Record<CategorySlug, TypeMeta> = {
    qdd_proprioceptive: { name: "Leg motors (QDD)", gloss: "Low gearing, easy to push back", color: "#4dabf7" },
    integrated_joint: { name: "Integrated joints", gloss: "Motor, gears and electronics in one", color: "#51cf66" },
    smart_servo: { name: "Smart servos", gloss: "Small, for hobby and research arms", color: "#ffb547" },
    harmonic_precision: { name: "Harmonic drives", gloss: "Very precise gearing", color: "#ff6b9a" },
    frameless_driver: { name: "Motor kits and drivers", gloss: "Parts for a custom build", color: "#9775fa" },
    cycloidal_premium: { name: "Cycloidal drives", gloss: "Built for heavy loads and shocks", color: "#66d9e8" },
};
