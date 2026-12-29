import { COMPANIES, type Company } from "../companies";
import { ALT_COMPANIES } from "../companies/alts";
import { normalizeShares } from "../concentration";
import { POLICY_MEASURES, type PolicyMeasure } from "../policy";
import { SITES, type Site } from "../sites";
import type { SourceId } from "../sourced";
import type { MetalId } from "./elements";
import { METALS_PATH } from "./index";
import { RESERVES, type ReserveCommodity, type ReserveRow } from "./reserves";
import {
    COBALT_REFINING_2023,
    METAL_STAGES,
    type MetalStage,
    stageEntry,
} from "./stage-shares";

// /metals/<region>: the magnet metal chain seen from one country or bloc.
// Everything here is a filter over the shared datasets (stage shares, USGS
// reserves, the company and site registry, policy measures); a region adds no
// figures of its own.

export interface MetalRegion {
    slug: string;
    name: string;
    // ISO codes the region sums over.
    countries: readonly string[];
    // Policy jurisdictions beyond the member countries (the EU).
    jurisdictions: readonly string[];
    // The country supply chain page, when one is live.
    countryPage?: string;
    // What the region covers, when the name alone is ambiguous.
    scope?: string;
    // Shown beside the name: the country's flag, the EU's for Europe, a
    // globe for a bloc with no flag of its own.
    emoji: string;
}

// The world, beside the regions in the switcher.
export const WORLD_EMOJI = "🌐";

// Europe: the EU plus the UK, Norway and Switzerland, and Greenland (Kingdom
// of Denmark), where the EU backs rare earth projects. Russia is left out.
const EUROPE = [
    "AT",
    "BE",
    "BG",
    "HR",
    "CY",
    "CZ",
    "DK",
    "EE",
    "FI",
    "FR",
    "DE",
    "GR",
    "HU",
    "IE",
    "IT",
    "LV",
    "LT",
    "LU",
    "MT",
    "NL",
    "PL",
    "PT",
    "RO",
    "SK",
    "SI",
    "ES",
    "SE",
    "GB",
    "NO",
    "CH",
    "IS",
    "GL",
] as const;

export const METAL_REGIONS: readonly MetalRegion[] = [
    {
        slug: "us",
        name: "United States",
        emoji: "🇺🇸",
        countries: ["US"],
        jurisdictions: [],
        countryPage: "/us",
    },
    {
        slug: "china",
        name: "China",
        emoji: "🇨🇳",
        countries: ["CN"],
        jurisdictions: [],
        countryPage: "/china",
    },
    {
        slug: "japan",
        name: "Japan",
        emoji: "🇯🇵",
        countries: ["JP"],
        jurisdictions: [],
        countryPage: "/japan",
    },
    {
        slug: "europe",
        name: "Europe",
        emoji: "🇪🇺",
        countries: EUROPE,
        jurisdictions: ["EU"],
        scope: "The EU, the UK, Norway, Switzerland, Iceland and Greenland. Russia is not included.",
    },
    { slug: "india", name: "India", emoji: "🇮🇳", countries: ["IN"], jurisdictions: [] },
    {
        slug: "seasia",
        name: "Southeast Asia",
        emoji: "🌏",
        countries: ["MM", "TH", "VN", "MY", "ID", "PH", "LA", "KH", "SG", "BN", "TL"],
        jurisdictions: [],
        scope: "The ASEAN members and Timor-Leste. Myanmar, Thailand, Vietnam and Malaysia hold the region's rare earths; Indonesia and the Philippines its cobalt.",
    },
];

export const metalRegionPath = (slug: string) => `${METALS_PATH}/${slug}`;

export function getMetalRegion(slug: string): MetalRegion | undefined {
    return METAL_REGIONS.find((r) => r.slug === slug);
}

const inRegion = (r: MetalRegion, code: string) => r.countries.includes(code);

// The three rows a region page reads: light rare earths (Nd stands for Nd and
// Pr, which share every figure), heavy rare earths (Dy for Dy and Tb) and
// cobalt.
export const REGION_METALS = [
    { id: "nd", label: "Light rare earths (Nd, Pr)" },
    { id: "dy", label: "Heavy rare earths (Dy, Tb)" },
    { id: "co", label: "Cobalt" },
] as const satisfies readonly { id: MetalId; label: string }[];

export type RegionShare =
    // The region's countries are named in the split.
    | {
          kind: "named";
          share: number;
          asOf: string;
          sources: SourceId[];
          estimated: boolean;
      }
    // A split exists but none of the region's countries is named in it; the
    // region sits somewhere in the unattributed rest.
    | { kind: "unnamed"; other: number; asOf: string; sources: SourceId[] }
    // The source lists every producing country and none is in the region.
    | { kind: "unlisted"; asOf: string; sources: SourceId[] }
    // No public country split for this stage.
    | { kind: "gap"; text: string; sources: string[] };

// The stage splits name only the largest miners and fold the rest into
// "other". Where the split comes from the same USGS table as the reserves
// dataset, which lists every producing country, the region's mining share is
// taken from those full rows, so a small member (the Philippines' cobalt,
// Vietnam's rare earths) still counts. Null when no table matches or no
// member produces.
function fullMiningShare(r: MetalRegion, sources: readonly string[]): number | null {
    const table = RESERVES.find((t) =>
        t.world.production2025.sources.some((s) => sources.includes(s)),
    );
    if (!table) return null;
    const rows = table.rows.filter((row) => inRegion(r, row.country));
    if (rows.length === 0) return null;
    const sum = rows.reduce((t, row) => t + row.production2025.value, 0);
    return sum / table.world.production2025.value;
}

// Cobalt refining: the drawn split folds small refiners into "other", but the
// USGS table behind it lists them all, so the region is summed over that.
function cobaltRefiningShare(r: MetalRegion): RegionShare {
    const s = COBALT_REFINING_2023;
    const base = { asOf: s.asOf, sources: s.sources };
    const mine = normalizeShares(s.value).countries.filter((c) =>
        inRegion(r, c.country),
    );
    if (mine.length === 0) return { kind: "unlisted", ...base };
    return {
        kind: "named",
        share: mine.reduce((t, c) => t + c.share, 0),
        estimated: s.confidence === "estimated",
        ...base,
    };
}

export function regionShare(
    r: MetalRegion,
    metal: MetalId,
    stage: MetalStage,
): RegionShare {
    if (metal === "co" && stage === "separation") return cobaltRefiningShare(r);
    const e = stageEntry(metal, stage);
    if (e.kind === "gap") return e;
    const base = { asOf: e.shares.asOf ?? "", sources: e.shares.sources };
    const full = stage === "mining" ? fullMiningShare(r, e.shares.sources) : null;
    if (full !== null)
        return {
            kind: "named",
            share: full,
            estimated: e.shares.confidence === "estimated",
            ...base,
        };
    const { countries, other } = normalizeShares(e.shares.value);
    const mine = countries.filter((c) => inRegion(r, c.country));
    if (mine.length === 0) return { kind: "unnamed", other, ...base };
    return {
        kind: "named",
        share: mine.reduce((s, c) => s + c.share, 0),
        estimated: e.shares.confidence === "estimated",
        ...base,
    };
}

export function regionReserves(
    r: MetalRegion,
    commodity: ReserveCommodity,
): ReserveRow[] {
    return (
        RESERVES.find((t) => t.commodity === commodity)?.rows.filter((row) =>
            inRegion(r, row.country),
        ) ?? []
    );
}

const RARE_EARTH_FREE: ReadonlySet<string> = new Set(ALT_COMPANIES.map((c) => c.id));

// Sites in the region at a magnet metal stage; rare-earth-free magnet
// makers' sites are left out, as their companies are.
export function regionSites(r: MetalRegion): Site[] {
    return SITES.filter(
        (s) =>
            inRegion(r, s.country) &&
            !RARE_EARTH_FREE.has(s.companyId) &&
            s.stages.some((st) => (METAL_STAGES as readonly string[]).includes(st)),
    ).sort(
        (a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name),
    );
}

// Companies at one stage that are headquartered in the region or run a site
// there at that stage. Rare-earth-free magnet makers are left out.
export function regionCompanies(r: MetalRegion, stage: MetalStage): Company[] {
    const local = new Set(
        SITES.filter((s) => inRegion(r, s.country) && s.stages.includes(stage)).map(
            (s) => s.companyId,
        ),
    );
    return COMPANIES.filter(
        (c) =>
            !RARE_EARTH_FREE.has(c.id) &&
            c.stages.includes(stage) &&
            (inRegion(r, c.hqCountry) || local.has(c.id)),
    ).sort((a, b) => a.name.localeCompare(b.name));
}

// Measures by the region's governments that reach a magnet metal stage.
export function regionMeasures(r: MetalRegion): PolicyMeasure[] {
    return POLICY_MEASURES.filter(
        (m) =>
            (inRegion(r, m.jurisdiction) || r.jurisdictions.includes(m.jurisdiction)) &&
            m.stages.some((st) => (METAL_STAGES as readonly string[]).includes(st)),
    );
}
