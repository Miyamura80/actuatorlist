import { ALT_TECHS } from "../../../../../../src/supply-chain/alts";
import { BOM_CASES } from "../../../../../../src/supply-chain/bom";
import { METALS } from "../../../../../../src/supply-chain/metals";
import { METAL_INVESTORS, METAL_INVESTOR_YEARS } from "../../../../../../src/supply-chain/metals/investors";
import { STAGE_SHARES, METAL_STAGES } from "../../../../../../src/supply-chain/metals/stage-shares";
import {
    METAL_STARTUP_SEGMENTS,
    METAL_STARTUPS,
    startupRaised,
} from "../../../../../../src/supply-chain/metals/startups";
import {
    MEASURE_STATUSES,
    MEASURE_STATUS_LABEL,
    MEASURE_TYPES,
    MEASURE_TYPE_LABEL,
    POLICY_MEASURES,
} from "../../../../../../src/supply-chain/policy";
import { MAGNET_CHAIN, PRECISION_CHAIN } from "../../../../../../src/supply-chain/processes";
import { STAGE_LABEL } from "../../../../../../src/supply-chain/stages";

// Numbers behind the /sc thumbnail variations, each read from the page's
// own dataset so the pictures stay true as the data grows.

export const ELEMENTS = METALS.map((m) => ({ symbol: m.symbol, name: m.name, heavy: m.class !== "light" }));

// The largest country's share of neodymium at each stage, mine to magnet.
export const ND_STAGES = METAL_STAGES.flatMap((stage) => {
    const entry = STAGE_SHARES.nd[stage];
    if (entry.kind !== "shares") return [];
    const values = Object.entries(entry.shares.value) as [string, number][];
    const total = values.reduce((t, [, v]) => t + v, 0);
    const [top, v] = values.filter(([k]) => k !== "other").sort((a, b) => b[1] - a[1])[0]!;
    return [{ stage: STAGE_LABEL[stage], top, share: v / total }];
});

// Neodymium mine output by country, as a share of the world.
export const ND_MINING: Record<string, number> = (() => {
    const entry = STAGE_SHARES.nd.mining;
    if (entry.kind !== "shares") return {};
    const values = Object.entries(entry.shares.value) as [string, number][];
    const total = values.reduce((t, [, v]) => t + v, 0);
    return Object.fromEntries(values.filter(([k]) => k !== "other").map(([k, v]) => [k, v / total]));
})();

export const STARTUP_RAISES = METAL_STARTUPS.map((s) => ({ name: s.name, raised: startupRaised(s) })).sort(
    (a, b) => b.raised - a.raised,
);

export const STARTUP_COUNTRIES: Record<string, number> = METAL_STARTUPS.reduce<Record<string, number>>(
    (m, s) => ({ ...m, [s.country]: (m[s.country] ?? 0) + 1 }),
    {},
);

export const STARTUP_SEGMENTS = (Object.keys(METAL_STARTUP_SEGMENTS) as (keyof typeof METAL_STARTUP_SEGMENTS)[]).map(
    (seg) => ({
        label: METAL_STARTUP_SEGMENTS[seg].label,
        names: METAL_STARTUPS.filter((s) => s.segment === seg).map((s) => s.name),
    }),
);

// Investor to startup links, for the network variation.
export const INVESTOR_LINKS = {
    investors: METAL_INVESTORS.map((i) => ({ name: i.name, type: i.type })),
    startups: METAL_STARTUPS.map((s) => s.id),
    links: METAL_INVESTORS.flatMap((inv, i) =>
        inv.deals.flatMap((d) => {
            const s = METAL_STARTUPS.findIndex((st) => st.id === d.startup);
            return s >= 0 ? [{ i, s }] : [];
        }),
    ),
};

export const DEALS_BY_YEAR = (() => {
    const [y0, y1] = METAL_INVESTOR_YEARS;
    const years = Array.from({ length: y1 - y0 + 1 }, (_, k) => y0 + k);
    return years.map((year) => ({
        year,
        deals: METAL_INVESTORS.reduce((t, inv) => t + inv.deals.filter((d) => d.year === year).length, 0),
    })).filter((y, k, all) => y.deals > 0 || all.slice(k).some((z) => z.deals > 0));
})();

export const CHAINS = [MAGNET_CHAIN, PRECISION_CHAIN].map((c) => ({ label: c.label, steps: c.steps.length }));

// Each teardown's top-level parts as shares of its cost.
// Each teardown's price, with the analyst range where there is one.
export const BOM_PRICES = BOM_CASES.map((c) => ({
    name: c.short ?? c.name,
    price: c.root.unitCost?.value ?? 0,
    range: c.root.unitCost?.range as [number, number] | undefined,
}));

export const ALT_FAMILIES = [...new Set(ALT_TECHS.map((t) => t.family))];
export const ALT_TRL = ALT_TECHS.map((t) => ({ name: t.short ?? t.name, family: ALT_FAMILIES.indexOf(t.family), trl: t.trl.value }));

export const POLICY_BY_JURISDICTION: Record<string, number> = POLICY_MEASURES.reduce<Record<string, number>>(
    (m, p) => ({ ...m, [p.jurisdiction]: (m[p.jurisdiction] ?? 0) + 1 }),
    {},
);

export const POLICY_BY_TYPE = MEASURE_TYPES.map((t) => ({
    label: MEASURE_TYPE_LABEL[t],
    count: POLICY_MEASURES.filter((m) => m.type === t).length,
}));

export const POLICY_BY_STATUS = MEASURE_STATUSES.map((s) => ({
    label: MEASURE_STATUS_LABEL[s],
    count: POLICY_MEASURES.filter((m) => m.status === s).length,
}));

export const EU_MEMBERS = [
    "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
    "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
];
