import { METAL_IDS, type MetalId } from "./elements";
import { type PricePoint, type PriceSeries, getSeries, sortedPoints } from "./prices";

// How pricey a metal is, as one to five dollar signs. The tier comes from the
// latest cited reading, so it moves when ./prices does. Like for like: the
// rare earths all use oxide, FOB China, the only form with a price for all
// five. Cobalt has no oxide series here, so it uses LME metal.

export type PriceTier = 1 | 2 | 3 | 4 | 5;

export interface TierBand {
    tier: PriceTier;
    // US$ per kg: from this price up to the next band's.
    from: number;
    label: string;
}

// The only place the thresholds live, cheapest first.
export const PRICE_TIERS: readonly TierBand[] = [
    { tier: 1, from: 0, label: "cheap" },
    { tier: 2, from: 10, label: "moderate" },
    { tier: 3, from: 50, label: "pricey" },
    { tier: 4, from: 150, label: "expensive" },
    { tier: 5, from: 500, label: "very expensive" },
];

const TIER_SERIES: Record<MetalId, string> = {
    nd: "nd-oxide",
    pr: "pr-oxide",
    dy: "dy-oxide",
    tb: "tb-oxide",
    sm: "sm-oxide",
    co: "co-metal",
};

// What the tiers compare, for the legend and the markdown twin.
export const TIER_BASIS =
    "Rare earths: oxide, export price from China. Cobalt: metal, London Metal Exchange.";

export function tierBand(usdPerKg: number): TierBand {
    const band = PRICE_TIERS.filter((b) => usdPerKg >= b.from).at(-1);
    if (!band) throw new Error(`no price tier for ${usdPerKg}`);
    return band;
}

// "under $10", "$10 to $50", "over $500": the rough range a tier stands for.
export function tierRange(tier: PriceTier): string {
    const from = PRICE_TIERS[tier - 1]?.from ?? 0;
    const to = PRICE_TIERS[tier]?.from;
    if (!to) return `over $${from}`;
    return from === 0 ? `under $${to}` : `$${from} to $${to}`;
}

export interface MetalPrice {
    band: TierBand;
    series: PriceSeries;
    reading: PricePoint;
}

// The latest reading of a metal's series and the tier it lands in.
export function metalPrice(id: MetalId): MetalPrice {
    const series = getSeries(TIER_SERIES[id]);
    const reading = series && sortedPoints(series).at(-1);
    if (!series || !reading) throw new Error(`no price reading for ${id}`);
    return { band: tierBand(reading.value.value), series, reading };
}

// Every source the six tiers rest on, and the newest date among the readings.
export function tierEvidence(): { sources: string[]; asOf: string } {
    const points = METAL_IDS.map((id) => metalPrice(id).reading.value);
    return {
        sources: [...new Set(points.flatMap((p) => p.sources))],
        asOf:
            points
                .map((p) => p.asOf)
                .sort()
                .at(-1) ?? "",
    };
}
