import { type Shares, normalizeShares } from "../concentration";
import type { Sourced } from "../sourced";
import { STAGE_LABEL, type Stage } from "../stages";
import type { MetalId } from "./elements";

// Who controls each step from ore to magnet, per element: country shares of
// output as Sourced share maps. Mining and separation are reported for all
// rare earths together, not per element, so the light rare earths (Nd, Pr)
// reuse the all-rare-earth figures and say so; samarium mining does too, as a
// labelled proxy. Where no public source splits a stage by country the entry
// is a gap with what is known in words.

export const METAL_STAGES = [
    "mining",
    "separation",
    "metal-alloy",
    "magnet",
] as const satisfies readonly Stage[];
export type MetalStage = (typeof METAL_STAGES)[number];

export type StageEntry =
    | { kind: "shares"; shares: Sourced<Shares> }
    | { kind: "gap"; text: string; sources: string[] };

// Rare earth mine production 2025, t REO. Other is the world total
// (390,000 t) less the named countries.
export const REE_MINING_2025: Sourced<Shares> = {
    value: { CN: 270000, US: 51000, AU: 29000, MM: 22000, TH: 4800, other: 13200 },
    unit: "t",
    sources: ["usgs-mcs-2026-ree"],
    asOf: "2025",
    confidence: "estimated",
    note: "Mine production, t REO, all rare earths together. Other is the world total (390,000 t) less named countries.",
};

export const REE_SEPARATION_2024: Sourced<Shares> = {
    value: { CN: 0.91, other: 0.09 },
    unit: "fraction",
    sources: ["iea-rare-earths-2025"],
    asOf: "2024",
    confidence: "estimated",
    note: "Share of refined rare earth output.",
};

export const NDFEB_MAGNETS_2024: Sourced<Shares> = {
    value: { CN: 0.94, other: 0.06 },
    unit: "fraction",
    sources: ["iea-rare-earths-2025"],
    asOf: "2024",
    confidence: "estimated",
    note: "Share of sintered permanent magnet output.",
};

export const METAL_ALLOY_2023: Sourced<Shares> = {
    value: { CN: 0.9, other: 0.1 },
    unit: "fraction",
    sources: ["reuters-goldman-ndpr-2023"],
    asOf: "2023",
    confidence: "estimated",
    note: "Goldman Sachs: China holds over 90% of the downstream metal and magnet segment; 90% is drawn, a floor.",
};

export const HREE_SEPARATION: Sourced<Shares> = {
    value: { CN: 0.95, other: 0.05 },
    unit: "fraction",
    sources: ["nus-eai-rare-earths-2025"],
    asOf: "2025",
    confidence: "estimated",
    note: "Heavy rare earth separation, China 95 to 98%; the low end is drawn.",
};

const COBALT_MINING_2025: Sourced<Shares> = {
    value: { CD: 230000, ID: 44000, other: 36000 },
    unit: "t",
    sources: ["usgs-mcs-2026-cobalt"],
    asOf: "2025",
    confidence: "estimated",
    note: "Mine production, t cobalt content. Other is the world total (310,000 t) less Congo (Kinshasa) and Indonesia.",
};

// China's share of magnets that use Dy and Tb, stated apart from all magnets.
const DYTB_MAGNETS_2024: Sourced<Shares> = {
    value: { CN: 0.94, other: 0.06 },
    unit: "fraction",
    sources: ["iea-ree-pathways-2026"],
    asOf: "2024",
    confidence: "estimated",
    note: "Output of NdFeB magnets that use dysprosium or terbium.",
};

const DYTB_METAL_2023: Sourced<Shares> = {
    ...METAL_ALLOY_2023,
    note: "Proxy: China's share of all rare earth metal and magnets, over 90% (Goldman Sachs), led by NdPr. No source splits Dy or Tb metal alone.",
};

const SM_MINING_PROXY_2025: Sourced<Shares> = {
    ...REE_MINING_2025,
    sources: ["usgs-mcs-2026-ree", "eu-crm-study-2023"],
    note: "Proxy: mine production of all rare earths, t REO. Samarium comes out of the same ore and no 2025 count splits it. An EU study put China at 68% of mined samarium on average over 2016 to 2020.",
};

const SM_SEPARATION_2025: Sourced<Shares> = {
    value: { CN: 1 },
    unit: "fraction",
    sources: ["spglobal-seg-2026", "miningcom-lynas-samarium-2026"],
    asOf: "2025",
    confidence: "estimated",
    note: "Separated samarium, europium and gadolinium oxides together, 2025. Lynas made the first samarium oxide outside China in Malaysia in March 2026, so China no longer makes all of it.",
};

// Cobalt refinery output 2023, t cobalt content: every country USGS
// gives a figure for. Other is the rounded world total (180,000 t) less these.
export const COBALT_REFINING_2023: Sourced<Shares> = {
    value: {
        CN: 147000,
        FI: 10627,
        CA: 4835,
        JP: 3800,
        NO: 3500,
        MG: 3400,
        AU: 2400,
        MA: 1506,
        RU: 1000,
        BE: 700,
        ZA: 500,
        ID: 400,
        FR: 127,
        MX: 50,
        other: 155,
    },
    unit: "t",
    sources: ["usgs-myb-2023-cobalt", "cobalt-institute-2026", "iea-gcmo-2026-market"],
    asOf: "2023",
    confidence: "estimated",
    note: "Refinery output, t cobalt content (USGS; China is an estimate). India may refine cobalt too, but USGS could not estimate how much. Newer counts of China's 2025 share: 79% (Cobalt Institute) and 76% (IEA).",
};

// Rows USGS marks NA in that table: output is possible, its size unknown.
export const COBALT_REFINING_UNKNOWN: readonly string[] = ["IN"];

const shares = (s: Sourced<Shares>): StageEntry => ({ kind: "shares", shares: s });
const gap = (text: string, sources: string[]): StageEntry => ({
    kind: "gap",
    text,
    sources,
});

const LIGHT: Record<MetalStage, StageEntry> = {
    mining: shares(REE_MINING_2025),
    separation: shares(REE_SEPARATION_2024),
    "metal-alloy": shares(METAL_ALLOY_2023),
    magnet: shares(NDFEB_MAGNETS_2024),
};

const HEAVY: Record<MetalStage, StageEntry> = {
    // The IEA's two figures bound China below about 43% but do not say which
    // country leads, so no split is drawn.
    mining: gap(
        "Myanmar mined over 40% of dysprosium and terbium in 2024, and with China about 83% (IEA). A Singapore brief puts the pair above 98%. No source we found gives China's share alone.",
        ["iea-ree-pathways-2026", "nus-eai-rare-earths-2025"],
    ),
    separation: shares(HREE_SEPARATION),
    "metal-alloy": shares(DYTB_METAL_2023),
    magnet: shares(DYTB_MAGNETS_2024),
};

const SMCO_MAGNET_GAP = gap(
    "No public split for samarium cobalt magnets. Figures for all rare earth magnets do not stand in: NdFeB is over 90% of that market.",
    ["iea-ree-pathways-2026"],
);

export const STAGE_SHARES: Record<MetalId, Record<MetalStage, StageEntry>> = {
    nd: LIGHT,
    pr: LIGHT,
    dy: HEAVY,
    tb: HEAVY,
    sm: {
        mining: shares(SM_MINING_PROXY_2025),
        separation: shares(SM_SEPARATION_2025),
        "metal-alloy": gap(
            "No public split for samarium metal or SmCo alloy. Less Common Metals in the UK makes both outside China.",
            ["rusi-rare-earths-2026"],
        ),
        magnet: SMCO_MAGNET_GAP,
    },
    co: {
        mining: shares(COBALT_MINING_2025),
        separation: shares(COBALT_REFINING_2023),
        "metal-alloy": gap(
            "No public split for cobalt magnet alloys. Magnets are a minor use: the largest outside batteries is superalloys, 20 kt in 2025.",
            ["cobalt-institute-2026"],
        ),
        magnet: SMCO_MAGNET_GAP,
    },
};

const STAGE_LABEL_FOR: Record<MetalId, Partial<Record<MetalStage, string>>> = {
    nd: {},
    pr: {},
    dy: {},
    tb: {},
    sm: { mining: "Mining (all rare earths)" },
    co: { separation: "Refining" },
};

export function stageEntry(metal: MetalId, stage: MetalStage): StageEntry {
    return STAGE_SHARES[metal][stage];
}

// The stage's name for this metal: cobalt is refined, not separated.
export function metalStageLabel(metal: MetalId, stage: MetalStage): string {
    return STAGE_LABEL_FOR[metal][stage] ?? STAGE_LABEL[stage];
}

const CHART_MIN = 0.01;

// A split as the charts draw it: countries under 1% move to Other so the
// legend stays short. The API and markdown keep every country.
export function chartSplit(s: Sourced<Shares>): Sourced<Shares> {
    const { countries, other } = normalizeShares(s.value);
    const small = countries.filter((c) => c.share < CHART_MIN);
    if (small.length === 0) return s;
    const value: Shares = Object.fromEntries(
        countries.filter((c) => c.share >= CHART_MIN).map((c) => [c.country, c.share]),
    );
    value.other = small.reduce((t, c) => t + c.share, other);
    const note = [s.note, "Countries under 1% are drawn in Other."];
    return { ...s, value, unit: "fraction", note: note.filter(Boolean).join(" ") };
}
