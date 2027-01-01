import { isPlaceholder } from "../../../src/catalog/evidence";
import type { Actuator } from "../types";
import { num, price, upTo } from "./format";

// The symbol a figure's level is drawn with (see the masks in actuators.css).
export type TierIcon = "usd" | "turn" | "fast" | "mass" | "lift" | "bolt" | "plug";

export interface ColumnDef {
    key: string;
    label: string;
    // "USD" prints as a leading $, everything else after the figure.
    unit: string;
    // numeric value for sorting and bars; null when not published
    value: (a: Actuator) => number | null;
    // how it renders as text
    display: (a: Actuator) => string;
    higherIsBetter: boolean;
    // Shown as four icons by default: the three figures where the next one
    // lights up. Left out where a level would hide what matters (backlash:
    // zero is different in kind from a little).
    tiers?: { icon: TierIcon; cuts: [number, number, number] };
}

// Every numeric spec the catalog can be sorted by, in table order.
export const COLUMNS: ColumnDef[] = [
    {
        key: "peak_torque_nm",
        label: "Peak torque",
        unit: "N·m",
        value: (a) => a.peak_torque_nm,
        display: (a) => upTo(a.peak_torque_nm, 1),
        higherIsBetter: true,
        tiers: { icon: "turn", cuts: [3, 15, 50] },
    },
    {
        key: "rated_torque_nm",
        label: "Rated torque",
        unit: "N·m",
        value: (a) => a.rated_torque_nm,
        display: (a) => upTo(a.rated_torque_nm, 1),
        higherIsBetter: true,
        tiers: { icon: "turn", cuts: [2, 8, 20] },
    },
    {
        key: "max_speed_rpm",
        label: "Max speed",
        unit: "rpm",
        value: (a) => a.max_speed_rpm,
        display: (a) => num(a.max_speed_rpm),
        higherIsBetter: true,
        tiers: { icon: "fast", cuts: [60, 150, 400] },
    },
    {
        key: "weight_g",
        label: "Weight",
        unit: "g",
        value: (a) => a.weight_g,
        display: (a) => num(a.weight_g),
        higherIsBetter: false,
        tiers: { icon: "mass", cuts: [100, 400, 800] },
    },
    {
        key: "price_usd",
        label: "Price",
        unit: "USD",
        value: (a) => a.price_usd,
        display: (a) => price(a.price_usd),
        higherIsBetter: false,
        tiers: { icon: "usd", cuts: [100, 250, 600] },
    },
    {
        key: "torque_density_nm_per_kg",
        label: "Torque density",
        unit: "N·m/kg",
        value: (a) => a.torque_density_nm_per_kg,
        display: (a) => upTo(a.torque_density_nm_per_kg, 1),
        higherIsBetter: true,
        tiers: { icon: "lift", cuts: [20, 45, 80] },
    },
    {
        key: "price_per_nm",
        label: "Price per N·m",
        unit: "USD",
        value: (a) => a.price_per_nm,
        display: (a) => (a.price_per_nm == null ? "–" : `$${num(a.price_per_nm, 1)}`),
        higherIsBetter: false,
        tiers: { icon: "usd", cuts: [6, 15, 40] },
    },
    {
        key: "peak_current_a",
        label: "Peak current",
        unit: "A",
        value: (a) => a.peak_current_a,
        display: (a) => upTo(a.peak_current_a, 1),
        higherIsBetter: true,
        tiers: { icon: "bolt", cuts: [5, 20, 50] },
    },
    {
        key: "power_w",
        label: "Power",
        unit: "W",
        value: (a) => a.power_w,
        display: (a) => num(a.power_w),
        higherIsBetter: true,
        tiers: { icon: "plug", cuts: [150, 250, 500] },
    },
    {
        key: "backlash_arcmin",
        label: "Backlash",
        unit: "arcmin",
        value: (a) => (isPlaceholder(a, "backlash_arcmin") ? null : a.backlash_arcmin),
        display: (a) => upTo(a.backlash_arcmin, 1),
        higherIsBetter: false,
    },
];

// The figures of a linear actuator, which pushes instead of turning.
export const LINEAR_COLUMNS: ColumnDef[] = [
    {
        key: "peak_force_n",
        label: "Peak force",
        unit: "N",
        value: (a) => a.peak_force_n ?? null,
        display: (a) => num(a.peak_force_n),
        higherIsBetter: true,
        tiers: { icon: "lift", cuts: [100, 500, 4000] },
    },
    {
        key: "rated_force_n",
        label: "Rated force",
        unit: "N",
        value: (a) => a.rated_force_n ?? null,
        display: (a) => num(a.rated_force_n),
        higherIsBetter: true,
        tiers: { icon: "lift", cuts: [200, 1000, 1500] },
    },
    {
        key: "max_speed_mm_s",
        label: "Max speed",
        unit: "mm/s",
        value: (a) => a.max_speed_mm_s ?? null,
        display: (a) => upTo(a.max_speed_mm_s, 1),
        higherIsBetter: true,
        tiers: { icon: "fast", cuts: [15, 100, 350] },
    },
    {
        // Has to fit the joint, so never rounded to a level.
        key: "stroke_mm",
        label: "Stroke",
        unit: "mm",
        value: (a) => a.stroke_mm ?? null,
        display: (a) => upTo(a.stroke_mm, 1),
        higherIsBetter: true,
    },
    {
        key: "force_density_n_per_kg",
        label: "Force density",
        unit: "N/kg",
        value: forceDensity,
        display: (a) => num(forceDensity(a)),
        higherIsBetter: true,
        tiers: { icon: "lift", cuts: [500, 1500, 3000] },
    },
];

function forceDensity(a: Actuator): number | null {
    return a.peak_force_n && a.weight_g ? (a.peak_force_n / a.weight_g) * 1000 : null;
}

export const isLinear = (a: Actuator) => a.category === "linear_actuator";

export const COLUMN_MAP: Record<string, ColumnDef> = Object.fromEntries(
    [...COLUMNS, ...LINEAR_COLUMNS].map((c) => [c.key, c]),
);

// The figure with its unit, e.g. "$399" or "48 N·m".
export function withUnit(c: ColumnDef, a: Actuator): string {
    const text = c.display(a);
    return c.value(a) == null || c.unit === "USD" ? text : `${text} ${c.unit}`;
}

// 1 to 4 for a published figure, null for a missing one or an untiered column.
export function tierOf(c: ColumnDef, a: Actuator): number | null {
    const v = c.value(a);
    if (v == null || !c.tiers) return null;
    // A price is judged as shown, so a part listed at $250 is in "$250 to $600".
    const seen = c.key === "price_usd" ? Math.round(v) : v;
    return 1 + c.tiers.cuts.filter((cut) => seen >= cut).length;
}

// What a level covers, e.g. "$100 to $250" or "50 N·m and up".
export function tierRange(c: ColumnDef, tier: number): string {
    const [lo, hi] = [c.tiers?.cuts[tier - 2], c.tiers?.cuts[tier - 1]];
    const d = c.unit === "USD" ? "$" : "";
    const u = d ? "" : ` ${c.unit}`;
    if (lo === undefined) return `under ${d}${hi}${u}`;
    if (hi === undefined) return `${d}${lo}${u} and up`;
    return `${d}${lo} to ${d}${hi}${u}`;
}
