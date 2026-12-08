import type { SourceId } from "../sourced";
import { METALS_PATH } from "./index";
import { METAL_STARTUPS, type MetalStartup } from "./startups";

// /metals/investors: who put money into the magnet metal startups on
// /metals/startups, one deal per investor per round, each with the source
// that names the investor. Only investors a source names are listed; most
// rounds have more backers than this.

export const METAL_INVESTORS_PATH = `${METALS_PATH}/investors`;
// Singular form, redirected to the page above.
export const METAL_INVESTORS_ALIAS = `${METALS_PATH}/investor`;

// What kind of money it is: the question this page answers is who, beyond
// venture funds, is paying for the chain.
export const INVESTOR_TYPES = ["venture", "corporate", "state", "finance"] as const;
export type InvestorType = (typeof INVESTOR_TYPES)[number];

export const INVESTOR_TYPE_LABEL: Record<InvestorType, string> = {
    venture: "Venture funds",
    corporate: "Corporates and their venture arms",
    state: "Governments and state funds",
    finance: "Asset managers and private equity",
};

export interface MetalDeal {
    // A startup id from ./startups.
    startup: string;
    round: string;
    year: number;
    lead: boolean;
    sources: SourceId[];
}

export interface MetalInvestor {
    name: string;
    type: InvestorType;
    // The fund's name on /investors, when it is one of the 29 top funds there.
    topFund?: string;
    deals: MetalDeal[];
}

const deal = (
    startup: string,
    round: string,
    year: number,
    sources: SourceId[],
    lead = false,
): MetalDeal => ({ startup, round, year, lead, sources });

// Shared rounds, so each investor in a round cites the same document.
const VULCAN_A = (lead = false) =>
    deal(
        "vulcan-elements",
        "Series A $65M",
        2025,
        ["axios-vulcan-series-a-2025"],
        lead,
    );
const NOVEON_B = (lead = false) =>
    deal(
        "noveon-magnetics",
        "Series B $75M",
        2023,
        ["citybiz-noveon-series-b-2023"],
        lead,
    );
const PHOENIX_B1 = (lead = false) =>
    deal(
        "phoenix-tailings",
        "Series B, first close $43M",
        2024,
        lead
            ? ["kitco-phoenix-bmw-yamaha-2024", "foley-phoenix-envisioning-2025"]
            : ["kitco-phoenix-bmw-yamaha-2024"],
        lead,
    );
const PHOENIX_B2 = deal("phoenix-tailings", "Series B, second close $33M", 2025, [
    "kitco-phoenix-sumitomo-2025",
    "bw-phoenix-series-b2-2025",
]);
const PHOENIX_B3 = deal("phoenix-tailings", "Series B-3 $40.2M", 2026, [
    "bw-phoenix-series-b3-2026",
]);
const CYCLIC_B = (lead = false) =>
    deal("cyclic-materials", "Series B $53M", 2024, ["bw-cyclic-series-b-2024"], lead);
const CYCLIC_C = (lead = false) =>
    deal("cyclic-materials", "Series C $75M", 2026, ["bw-cyclic-series-c-2026"], lead);
const CYCLIC_GROWTH = (lead = false) =>
    deal(
        "cyclic-materials",
        "Growth round $75M",
        2026,
        ["bw-cyclic-growth-2026"],
        lead,
    );
const NIRON_2023 = deal("niron-magnetics", "Strategic round $33M", 2023, [
    "bw-niron-2023",
    "esgtoday-niron-gm-stellantis",
]);
const NIRON_2024 = (lead = false) =>
    deal("niron-magnetics", "Strategic round $25M", 2024, ["niron-samsung-2024"], lead);
const HERTHA_A = (lead = false) =>
    deal("hertha-metals", "Series A $133.65M", 2026, ["bw-hertha-series-a-2026"], lead);
const NTH_B = (lead = false) =>
    deal("nth-cycle", "Series B $37M", 2023, ["ornl-nth-cycle-series-b"], lead);
const REETEC = (lead = false) =>
    deal("reetec", "Plant financing EUR 115M", 2022, ["techmet-reetec-2022"], lead);
const CAREMAG = deal("carester", "Caremag financing EUR 216M", 2025, [
    "fastmarkets-caremag-2025",
]);
// Definitive agreements signed in July 2026; not closed as of 30 September 2026.
const CARESTER_STAKE = deal("carester", "13.6% stake, agreed, not yet closed", 2026, [
    "mining-usar-carester-stake-2026",
    "sec-usar-10q-q3-2026",
]);

const inv = (
    name: string,
    type: InvestorType,
    deals: MetalDeal[],
    topFund?: string,
): MetalInvestor => ({ name, type, deals, ...(topFund ? { topFund } : {}) });

export const METAL_INVESTORS: MetalInvestor[] = [
    // Venture funds
    inv("Altimeter Capital", "venture", [VULCAN_A(true)]),
    inv("Khosla Ventures", "venture", [HERTHA_A(true)], "Khosla"),
    inv("Doerr Capital", "venture", [HERTHA_A(true)]),
    inv("Gates Frontier", "venture", [HERTHA_A()]),
    inv("ArcTern Ventures", "venture", [CYCLIC_B(true)]),
    inv("Energy Impact Partners", "venture", [CYCLIC_B()]),
    inv("Envisioning Partners", "venture", [PHOENIX_B1(true), PHOENIX_B2]),
    inv("Builders Vision", "venture", [PHOENIX_B2]),
    inv("MPower Partners", "venture", [PHOENIX_B2]),
    inv("Escape Velocity", "venture", [PHOENIX_B2]),
    inv("Geodesic Alliance Fund", "venture", [PHOENIX_B3]),
    inv("VoLo Earth Ventures", "venture", [NTH_B(true)]),
    // Corporates and their venture arms
    inv("BMW i Ventures", "corporate", [PHOENIX_B1(), CYCLIC_B()]),
    inv("Yamaha Motor Ventures", "corporate", [PHOENIX_B1(), PHOENIX_B2]),
    inv("Presidio Ventures (Sumitomo)", "corporate", [PHOENIX_B2]),
    inv("Traxys", "corporate", [PHOENIX_B3]),
    inv("Eni Next", "corporate", [PHOENIX_B3]),
    inv("Hitachi Ventures", "corporate", [CYCLIC_B()]),
    inv("Microsoft Climate Innovation Fund", "corporate", [CYCLIC_B()]),
    inv("ERI", "corporate", [CYCLIC_GROWTH()]),
    inv("GM Ventures", "corporate", [NIRON_2023]),
    inv("Stellantis Ventures", "corporate", [NIRON_2023]),
    inv("Samsung Ventures", "corporate", [NIRON_2024(true)]),
    inv("Allison Transmission", "corporate", [NIRON_2024()]),
    inv("Magna", "corporate", [NIRON_2024()]),
    inv("Toyota Ventures", "corporate", [HERTHA_A()]),
    inv("Siemens Financial Services", "corporate", [HERTHA_A()]),
    inv("Caterpillar Venture Capital", "corporate", [NTH_B()]),
    inv("LKAB", "corporate", [REETEC(true)]),
    inv("Iwatani", "corporate", [CAREMAG]),
    inv("USA Rare Earth", "corporate", [CARESTER_STAKE]),
    // Governments and state funds
    inv("US government", "state", [
        HERTHA_A(),
        deal("reecycle", "Defense Production Act award $5.1M", 2025, [
            "rr-reecycle-dod-2025",
        ]),
    ]),
    inv("Bpifrance", "state", [
        deal(
            "magreesource",
            "Series A EUR 23M",
            2025,
            ["siliconcanals-magreesource-2025"],
            true,
        ),
    ]),
    inv("French state", "state", [CAREMAG]),
    inv("JOGMEC", "state", [CAREMAG]),
    inv("BDC Capital", "state", [CYCLIC_B()]),
    inv("Canada Growth Fund", "state", [CYCLIC_C()]),
    // Asset managers and private equity
    inv("One Investment Management", "finance", [
        VULCAN_A(),
        deal(
            "noveon-magnetics",
            "Series C $215M",
            2026,
            ["newswire-noveon-series-c-2026"],
            true,
        ),
    ]),
    inv("NGP Energy Capital", "finance", [NOVEON_B(true)]),
    inv("Aventurine Partners", "finance", [NOVEON_B(true)]),
    inv("T. Rowe Price", "finance", [CYCLIC_C(true), CYCLIC_GROWTH(true)]),
    inv("TechMet", "finance", [REETEC()]),
    inv("InfraVia", "finance", [CARESTER_STAKE]),
];

const BY_ID = new Map(METAL_STARTUPS.map((s) => [s.id, s]));

export function dealStartup(d: MetalDeal): MetalStartup {
    const s = BY_ID.get(d.startup);
    if (!s) throw new Error(`Unknown startup: ${d.startup}`);
    return s;
}

// Startups with no named backer yet, so the page can say so.
export function unbackedStartups(): MetalStartup[] {
    const backed = new Set(
        METAL_INVESTORS.flatMap((i) => i.deals.map((d) => d.startup)),
    );
    return METAL_STARTUPS.filter((s) => !backed.has(s.id));
}

export const METAL_INVESTOR_YEARS: [number, number] = [2022, 2027];
