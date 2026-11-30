import type { Company } from "../companies";
import { formatValue } from "../format";
import { getCompany } from "../registry";
import type { SourceId, Sourced } from "../sourced";
import { type MetalRegion, regionCompanies } from "./regions";
import type { MetalStage } from "./stage-shares";

// Who leads one stage inside one region: company amounts (quota, output or
// capacity) over the region's total where a source gives one, else over the
// companies listed. Only figures a source states; a stage with no company
// figures says so rather than guessing.

interface LeaderTable {
    region: string;
    stage: MetalStage;
    // What the amounts measure, shown as the caption.
    basis: string;
    unit: string;
    // The region's whole, when known; shares are then of the region.
    total?: Sourced<number>;
    amounts: Record<string, Sourced<number>>;
    note?: string;
}

const amount = (
    value: number,
    unit: string,
    asOf: string,
    sources: SourceId[],
    confidence: Sourced<number>["confidence"] = "reported",
    note?: string,
): Sourced<number> => ({
    value,
    unit,
    asOf,
    sources,
    confidence,
    ...(note ? { note } : {}),
});

const QUOTAS: SourceId[] = [
    "asianmetal-ree-quota-2024-1",
    "asianmetal-ree-quota-2024-2",
];
const IEEE: SourceId[] = ["ieee-us-magnet-plants-2025"];

export const REGION_LEADERS: LeaderTable[] = [
    {
        region: "china",
        stage: "mining",
        basis: "2024 rare earth mining quota",
        unit: "t REO",
        total: amount(270000, "t REO", "2024", QUOTAS),
        amounts: {
            "china-northern-rare-earth": amount(188650, "t REO", "2024", QUOTAS),
            "china-rare-earth-group": amount(81350, "t REO", "2024", QUOTAS),
        },
        note: "China's two state groups hold every mining quota.",
    },
    {
        region: "china",
        stage: "separation",
        basis: "2024 first-batch smelting and separation quota",
        unit: "t",
        total: amount(127000, "t", "2024", ["asianmetal-ree-quota-2024-1"]),
        amounts: {
            "china-northern-rare-earth": amount(88010, "t", "2024", [
                "asianmetal-ree-quota-2024-1",
            ]),
            "china-rare-earth-group": amount(38990, "t", "2024", [
                "asianmetal-ree-quota-2024-1",
            ]),
        },
        note: "The first of the year's two batches; the second was the same size, but its split was not checked.",
    },
    {
        region: "china",
        stage: "magnet",
        basis: "2024 NdFeB magnet output",
        unit: "t",
        total: amount(
            300000,
            "t",
            "2024",
            ["skillings-magnet-capacity-2026"],
            "estimated",
            "Industry estimate of China's 2024 output, about 300,000 t.",
        ),
        amounts: {
            "jl-mag": amount(
                29300,
                "t",
                "2024",
                ["smm-jlmag-2024-briefing"],
                "reported",
                "Magnet blanks.",
            ),
        },
        note: "Only JL MAG publishes its tonnage; the other makers' output is not public.",
    },
    {
        region: "us",
        stage: "separation",
        basis: "2025 NdPr oxide output",
        unit: "t",
        amounts: {
            "mp-materials": amount(2599, "t", "2025", ["mp-results-fy2025"]),
        },
        note: "Energy Fuels also separates NdPr at White Mesa but publishes no yearly tonnage.",
    },
    {
        region: "us",
        stage: "magnet",
        basis: "Operating sintered NdFeB capacity",
        unit: "t/yr",
        amounts: {
            "noveon-magnetics": amount(
                2000,
                "t/yr",
                "2025",
                IEEE,
                "reported",
                "Company claim.",
            ),
            vac: amount(
                1500,
                "t/yr",
                "2025",
                IEEE,
                "reported",
                "e-VAC, Sumter: design capacity.",
            ),
            "mp-materials": amount(
                1000,
                "t/yr",
                "2025",
                ["hillwood-mp-independence-2025"],
                "reported",
                "Independence, Fort Worth: initial capacity.",
            ),
        },
        note: "Plants still being built (Vulcan Elements, USA Rare Earth, MP's 10X) are left out until they run.",
    },
];

export interface LeaderRow {
    companyId: string;
    amount: Sourced<number>;
    // Of the region's total, or of the listed companies when no total.
    share: number;
}

export type RegionLeaders =
    | {
          kind: "table";
          basis: string;
          unit: string;
          // "region": shares of the region's whole; "listed": of the rows.
          of: "region" | "listed";
          total?: Sourced<number>;
          rows: LeaderRow[];
          // False for a lone company over no regional total: its share of
          // itself says nothing, so only its amount shows.
          ranked: boolean;
          note?: string;
      }
    // One company works this stage here, with no figure to rank.
    | { kind: "single"; companyId: string }
    // No company figures; `tracked` companies work the stage here.
    | { kind: "none"; tracked: number };

export function regionLeaders(r: MetalRegion, stage: MetalStage): RegionLeaders {
    const t = REGION_LEADERS.find((x) => x.region === r.slug && x.stage === stage);
    if (t) {
        const entries = Object.entries(t.amounts).filter(([id]) => getCompany(id));
        const whole = t.total?.value ?? entries.reduce((s, [, a]) => s + a.value, 0);
        return {
            kind: "table",
            basis: t.basis,
            unit: t.unit,
            of: t.total ? "region" : "listed",
            ...(t.total ? { total: t.total } : {}),
            rows: entries
                .map(([companyId, a]) => ({
                    companyId,
                    amount: a,
                    share: whole > 0 ? a.value / whole : 0,
                }))
                .sort((a, b) => b.share - a.share),
            ranked: Boolean(t.total) || entries.length > 1,
            ...(t.note ? { note: t.note } : {}),
        };
    }
    const cs = regionCompanies(r, stage);
    const [only] = cs;
    if (cs.length === 1 && only) return { kind: "single", companyId: only.id };
    return { kind: "none", tracked: cs.length };
}

// Every company id a table names, for the registry tests.
export function leaderCompanyIds(): string[] {
    return REGION_LEADERS.flatMap((t) => Object.keys(t.amounts));
}

// "188.7 kt REO", "2 kt/yr": tonnes scaled, with the basis's qualifier.
export function leaderAmountText(s: Sourced<number>): string {
    const unit = s.unit ?? "t";
    return `${formatValue(s.value, "t")}${unit.slice(1)}`;
}

// The stage's companies here: those the registry tags at the stage, plus any
// a leader table ranks (China Northern holds a mining quota though its own
// record lists only separation and metal).
export function stageCompanies(r: MetalRegion, stage: MetalStage): Company[] {
    const tagged = regionCompanies(r, stage);
    const have = new Set(tagged.map((c) => c.id));
    const t = REGION_LEADERS.find((x) => x.region === r.slug && x.stage === stage);
    const extra = Object.keys(t?.amounts ?? {})
        .filter((id) => !have.has(id))
        .flatMap((id) => getCompany(id) ?? []);
    return [...tagged, ...extra].sort((a, b) => a.name.localeCompare(b.name));
}
