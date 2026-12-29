import { NDFEB_PER_HUMANOID } from "../perspective";
import type { Sourced } from "../sourced";
import { METAL_IDS, type MetalId } from "./elements";
import { ND_IN_NDPR, TB_FRACTION, TOTAL_RE_FRACTION } from "./grades";

// How much of each metal sits in one humanoid's magnets: the published 2 to
// 4.5 kg of NdFeB per robot times each metal's share of the magnet. The rough
// number is the middle of the magnet mass times the middle of the share; the
// range multiplies low by low and high by high.

// Dysprosium in robot motor magnets. The published per-robot estimate assumes
// half H and half SH grade (2.8% and 4.2% Dy) with half the Dy saved by
// diffusing it in, which gives 35 to 79 g on 2 to 4.5 kg.
export const HUMANOID_DY_FRACTION: Sourced<number> = {
    value: 0.0175,
    unit: "fraction",
    sources: ["fai-robot-magnets", "arnold-dysprosium-2015"],
    asOf: "2026",
    confidence: "estimated",
    note: "35 to 79 g of Dy on 2 to 4.5 kg of magnet; makers do not disclose their grades.",
};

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
export const HUMANOID_SAMARIUM: Sourced<number> = {
    value: 0,
    unit: "g",
    sources: ["humanoid-guide-magnets"],
    asOf: "2026",
    confidence: "estimated",
    note: "None typical: almost every humanoid joint motor uses sintered NdFeB, which has no samarium.",
};

type Span = readonly [low: number, mid: number, high: number];

const span = (s: Sourced<number>): Span => [
    s.range?.[0] ?? s.value,
    s.value,
    s.range?.[1] ?? s.value,
];

function grams(share: Span, parts: Sourced<number>[], note: string): Sourced<number> {
    const kg = span(NDFEB_PER_HUMANOID);
    const g = (i: 0 | 1 | 2) => Math.round(kg[i] * share[i] * 1000);
    return {
        value: g(1),
        unit: "g",
        range: [g(0), g(2)],
        sources: [...new Set([NDFEB_PER_HUMANOID, ...parts].flatMap((p) => p.sources))],
        asOf: NDFEB_PER_HUMANOID.asOf,
        confidence: "modeled",
        note: `2 to 4.5 kg of NdFeB per humanoid x ${note}`,
    };
}

// Nd and Pr share what is left of the rare earth after Dy.
const NDPR = TOTAL_RE_FRACTION.value - HUMANOID_DY_FRACTION.value;
const NDPR_PARTS = [TOTAL_RE_FRACTION, HUMANOID_DY_FRACTION, ND_IN_NDPR];
const [ndLow, ndMid, ndHigh] = span(ND_IN_NDPR);

const MASS: Record<MetalId, Sourced<number>> = {
    nd: grams(
        [NDPR * ndLow, NDPR * ndMid, NDPR * ndHigh],
        NDPR_PARTS,
        "about 30% NdPr x 75 to 80% Nd.",
    ),
    pr: grams(
        [NDPR * (1 - ndHigh), NDPR * (1 - ndMid), NDPR * (1 - ndLow)],
        NDPR_PARTS,
        "about 30% NdPr x 20 to 25% Pr.",
    ),
    dy: grams(span(HUMANOID_DY_FRACTION), [HUMANOID_DY_FRACTION], "1.75% Dy."),
    tb: grams(span(TB_FRACTION), [TB_FRACTION], "0 to 1% Tb."),
    sm: HUMANOID_SAMARIUM,
    co: grams(span(COBALT_FRACTION), [COBALT_FRACTION], "0.4 to 1.5% Co."),
};

export type MassTier = 1 | 2 | 3 | 4 | 5;

// Grams where each step starts, lightest first. The only place they live.
export const MASS_TIERS: readonly { tier: MassTier; from: number }[] = [
    { tier: 1, from: 0 },
    { tier: 2, from: 20 },
    { tier: 3, from: 40 },
    { tier: 4, from: 100 },
    { tier: 5, from: 500 },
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

// To the nearest 5 g under 100 g and the nearest 50 g above: these estimates
// are no finer than that.
function roughen(g: number): string {
    const step = g < 100 ? 5 : 50;
    return (Math.round(g / step) * step).toLocaleString("en-US");
}

// "~750 g", or "none typical".
export function massText(id: MetalId): string {
    const { value } = MASS[id];
    return value === 0 ? "none typical" : `~${roughen(value)} g`;
}

// "450 to 1,100 g", or "none typical".
export function massRangeText(id: MetalId): string {
    const { range } = MASS[id];
    return range ? `${roughen(range[0])} to ${roughen(range[1])} g` : massText(id);
}

export function massSources(): string[] {
    return [...new Set(METAL_IDS.flatMap((id) => MASS[id].sources))];
}

// How the numbers are made, for the popup and the markdown twin.
export const MASS_BASIS =
    "Our estimate: 2 to 4.5 kg of magnets per robot times each metal's share. We show the middle. Adding up each robot's joints gives less.";
