import {
    HUMANOIDS,
    HUMANOIDS_AS_OF,
    type HumanoidTotals,
    fleetSpread,
} from "../../humanoids";
import { NDFEB_PER_HUMANOID } from "../perspective";
import type { Sourced } from "../sourced";
import { METAL_IDS, type MetalId } from "./elements";

// How much of each metal sits in one humanoid's magnets: the median of the
// joint-by-joint totals /humanoids shows, so the two pages agree and follow
// the fleet. The range runs from the lightest robot to the heaviest.

export const COBALT_FRACTION: Sourced<number> = {
    value: 0.0095,
    unit: "fraction",
    range: [0.004, 0.015],
    sources: ["jda-ndfeb-composition"],
    asOf: "2023",
    confidence: "estimated",
    note: "Example recipe: 0.4 to 1.5% Co.",
};

// Samarium goes into SmCo magnets, not NdFeB, and nearly every humanoid joint
// motor is built on NdFeB. A cited none, which is not the same as unknown.
const HUMANOID_SAMARIUM: Sourced<number> = {
    value: 0,
    unit: "g",
    sources: ["humanoid-guide-magnets"],
    asOf: "2026",
    confidence: "estimated",
    note: "None typical: almost every humanoid joint motor uses sintered NdFeB, which has no samarium.",
};

// The rare-earth split of /humanoids cites its own registry; these are the
// same documents in this one.
const SPLIT_SOURCES = [
    "fai-robot-magnets",
    "jda-ndfeb-composition",
    "crystals-gbd-2023",
];

// "October 2026" there, "2026-10" here.
const AS_OF = new Date(`1 ${HUMANOIDS_AS_OF} UTC`).toISOString().slice(0, 7);

const toGrams = (kg: number) => Math.round(kg * 1e6) / 1000;

function grams(
    kg: (t: HumanoidTotals) => number,
    sources: string[],
    note: string,
): Sourced<number> {
    const { low, median, high } = fleetSpread(kg);
    return {
        value: toGrams(median),
        unit: "g",
        range: [toGrams(low), toGrams(high)],
        sources,
        asOf: AS_OF,
        confidence: "modeled",
        note,
    };
}

const split = (el: keyof HumanoidTotals["reeKg"]) =>
    grams(
        (t) => t.reeKg[el].value,
        SPLIT_SOURCES,
        "Median of the per-joint totals on /humanoids.",
    );

const MASS: Record<MetalId, Sourced<number>> = {
    nd: split("nd"),
    pr: split("pr"),
    dy: split("dy"),
    tb: split("tb"),
    sm: HUMANOID_SAMARIUM,
    // /humanoids has no cobalt split, so its magnet mass times the share.
    co: grams(
        (t) => t.magnetMassKg.value * COBALT_FRACTION.value,
        [...new Set([...SPLIT_SOURCES, ...COBALT_FRACTION.sources])],
        "Median magnet mass on /humanoids x the middle Co share.",
    ),
};

export type MassTier = 1 | 2 | 3 | 4 | 5;

// Grams where each step starts, lightest first. The only place they live.
export const MASS_TIERS: readonly { tier: MassTier; from: number }[] = [
    { tier: 1, from: 0 },
    { tier: 2, from: 8 },
    { tier: 3, from: 15 },
    { tier: 4, from: 50 },
    { tier: 5, from: 150 },
];

// Null for none: no step is lit.
export function massTier(g: number): MassTier | null {
    if (g <= 0) return null;
    return MASS_TIERS.filter((b) => g >= b.from).at(-1)?.tier ?? null;
}

export interface HumanoidMass {
    grams: Sourced<number>;
    tier: MassTier | null;
}

export function humanoidMass(id: MetalId): HumanoidMass {
    const mass = MASS[id];
    return { grams: mass, tier: massTier(mass.value) };
}

// To the nearest 10 g, 5 g under 100 g and 1 g under 20 g: these estimates are
// no finer than that.
function roughen(g: number): string {
    const step = g < 20 ? 1 : g < 100 ? 5 : 10;
    return (Math.round(g / step) * step).toLocaleString("en-US");
}

// "~300 g", or "none typical".
export function massText(id: MetalId): string {
    const { value } = MASS[id];
    return value === 0 ? "none typical" : `~${roughen(value)} g`;
}

// "130 to 660 g", or "none typical".
export function massRangeText(id: MetalId): string {
    const { range } = MASS[id];
    return range ? `${roughen(range[0])} to ${roughen(range[1])} g` : massText(id);
}

export function massSources(): string[] {
    return [
        ...new Set([
            ...METAL_IDS.flatMap((id) => MASS[id].sources),
            ...NDFEB_PER_HUMANOID.sources,
        ]),
    ];
}

const [publishedLow, publishedHigh] = NDFEB_PER_HUMANOID.range ?? [];

// How the numbers are made, for the popup and the markdown twin.
export const MASS_BASIS = `Our estimate: magnets added up joint by joint, median of ${HUMANOIDS.length} robots. Ranges run from the lightest robot to the heaviest. The published estimate is higher: ${publishedLow} to ${publishedHigh} kg of magnets (Foundation for American Innovation).`;
