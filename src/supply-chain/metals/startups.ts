import type { CountryCode } from "../countries";
import type { SourceId, Sourced } from "../sourced";
import { METALS_PATH } from "./index";

// /metals/startups: privately funded companies building the magnet metal
// chain outside the incumbents, sized by disclosed money raised. Each round
// is its own sourced figure; a company total is their sum, and `floor` marks
// a total that leaves out undisclosed rounds. Equity and grants both count;
// loans and offtake deals do not.

export const METAL_STARTUPS_PATH = `${METALS_PATH}/startups`;

// Where in the chain the company works, ore to magnet. Stable per company.
export type MetalStartupSegment =
    | "separation"
    | "metal"
    | "magnet"
    | "recycling"
    | "ree-free";

export const METAL_STARTUP_SEGMENTS: Record<
    MetalStartupSegment,
    { label: string; blurb: string }
> = {
    separation: {
        label: "Separation and refining",
        blurb: "Split mixed concentrate into single rare earth oxides, or refine cobalt and nickel",
    },
    metal: {
        label: "Metal and feedstock",
        blurb: "Reduce oxides to metal, or make the iron and alloys a magnet is pressed from",
    },
    magnet: { label: "Magnets", blurb: "Sinter or bond NdFeB magnets" },
    recycling: {
        label: "Recycling",
        blurb: "Recover rare earths from scrapped motors, drives and magnets",
    },
    "ree-free": {
        label: "Rare-earth-free magnets",
        blurb: "Permanent magnets made without rare earths",
    },
};

export interface MetalStartupRound {
    label: string;
    amount: Sourced<number>;
    lead?: string;
}

export interface MetalStartup {
    id: string;
    name: string;
    segment: MetalStartupSegment;
    country: CountryCode;
    hq: string;
    // Omitted when we could not confirm the company's own domain.
    url?: string;
    // The registry record, when the company is in it; its page links there.
    companyId?: string;
    rounds: MetalStartupRound[];
    // True when earlier or later rounds are undisclosed, so the sum is a floor.
    floor: boolean;
    // What the company makes, in our words.
    note: string;
    // A pending listing or other change of status.
    status?: Sourced<string>;
}

const usd = (
    value: number,
    asOf: string,
    sources: SourceId[],
    note?: string,
): Sourced<number> => ({
    value,
    unit: "USD",
    asOf,
    sources,
    confidence: note ? "estimated" : "reported",
    ...(note ? { note } : {}),
});

export const METAL_STARTUPS: MetalStartup[] = [
    {
        id: "noveon-magnetics",
        name: "Noveon Magnetics",
        segment: "magnet",
        country: "US",
        hq: "San Marcos, Texas",
        url: "https://noveon.co/",
        companyId: "noveon-magnetics",
        rounds: [
            {
                label: "Series B",
                amount: usd(75e6, "2023-05", ["citybiz-noveon-series-b-2023"]),
                lead: "NGP Energy Capital",
            },
            {
                label: "Series C",
                amount: usd(215e6, "2026-01", ["newswire-noveon-series-c-2026"]),
                lead: "One Investment Management",
            },
        ],
        floor: true,
        note: "Sintered NdFeB magnets made partly from recycled magnet feed.",
    },
    {
        id: "carester",
        name: "Carester",
        segment: "separation",
        country: "FR",
        hq: "Lyon",
        url: "https://www.carester.fr/en/",
        rounds: [
            {
                label: "Caremag plant financing",
                amount: usd(
                    235e6,
                    "2025-03",
                    ["fastmarkets-caremag-2025"],
                    "EUR 216M at about 1.09 USD per EUR. Mixes French public grants and advances with Japanese investment through a joint venture.",
                ),
            },
        ],
        floor: true,
        note: "Separates heavy rare earths and recycles magnets at its Caremag plant in Lacq.",
    },
    {
        id: "cyclic-materials",
        name: "Cyclic Materials",
        segment: "recycling",
        country: "CA",
        hq: "Toronto",
        companyId: "cyclic-materials",
        rounds: [
            {
                label: "Equity to date, through Series C",
                amount: usd(162e6, "2026-01", ["bw-cyclic-series-c-2026"]),
                lead: "T. Rowe Price",
            },
        ],
        floor: true,
        note: "Recovers mixed rare earth oxide from scrapped motors, wind turbines and MRI machines.",
    },
    {
        id: "hertha-metals",
        name: "Hertha Metals",
        segment: "metal",
        country: "US",
        hq: "Texas",
        rounds: [
            {
                label: "Series A",
                amount: usd(133.65e6, "2026-09", ["bw-hertha-series-a-2026"]),
            },
        ],
        floor: false,
        note: "High-purity iron for steel and for NdFeB magnets; the Series A includes US government equity.",
    },
    {
        id: "reetec",
        name: "REEtec",
        segment: "separation",
        country: "NO",
        hq: "Porsgrunn",
        rounds: [
            {
                label: "Plant financing",
                amount: usd(
                    117e6,
                    "2022-11",
                    ["techmet-reetec-2022"],
                    "EUR 115M at about 1.02 USD per EUR.",
                ),
                lead: "LKAB",
            },
        ],
        floor: true,
        note: "Separates rare earth oxides at Herøya with a solvent-free process.",
    },
    {
        id: "phoenix-tailings",
        name: "Phoenix Tailings",
        segment: "metal",
        country: "US",
        hq: "Exeter, New Hampshire",
        companyId: "phoenix-tailings",
        rounds: [
            {
                label: "Series B, three closes",
                amount: usd(116.6e6, "2026-02", ["bw-phoenix-series-b3-2026"]),
            },
        ],
        floor: true,
        note: "Refines rare earth oxides and reduces them to metal without molten fluoride salts.",
    },
    {
        id: "niron-magnetics",
        name: "Niron Magnetics",
        segment: "ree-free",
        country: "US",
        hq: "Minneapolis, Minnesota",
        url: "https://www.nironmagnetics.com/",
        companyId: "niron-magnetics",
        rounds: [
            { label: "2021 round", amount: usd(21.3e6, "2021-07", ["bw-niron-2021"]) },
            {
                label: "2023 strategic round",
                amount: usd(33e6, "2023-11", ["bw-niron-2023"]),
            },
            {
                label: "2024 strategic round",
                amount: usd(25e6, "2024-02", ["niron-samsung-2024"]),
                lead: "Samsung Ventures",
            },
        ],
        floor: true,
        note: "Iron nitride permanent magnets with no rare earths.",
    },
    {
        id: "vulcan-elements",
        name: "Vulcan Elements",
        segment: "magnet",
        country: "US",
        hq: "Durham, North Carolina",
        url: "https://vulcanelements.com/",
        companyId: "vulcan-elements",
        rounds: [
            {
                label: "Series A",
                amount: usd(65e6, "2025-08", ["axios-vulcan-series-a-2025"]),
                lead: "Altimeter Capital",
            },
        ],
        floor: true,
        note: "Sintered NdFeB magnets for defence and drones; federal loans are not counted here.",
    },
    {
        id: "nth-cycle",
        name: "Nth Cycle",
        segment: "separation",
        country: "US",
        hq: "Beachwood, Ohio",
        rounds: [
            {
                label: "Series A",
                amount: usd(12.5e6, "2022-01", ["prn-nth-cycle-series-a-2022"]),
            },
            {
                label: "Series B and non-dilutive",
                amount: usd(44e6, "2024", ["ornl-nth-cycle-series-b"]),
                lead: "VoLo Earth Ventures",
            },
        ],
        floor: true,
        note: "Electro-extraction of cobalt and nickel from scrap and low-grade ore.",
        status: {
            value: "Merging with Kensington Capital Acquisition Corp. VI to list in the US; pending as of the October 2026 S-4.",
            sources: ["sec-kensington-nth-cycle-s4-2026"],
            asOf: "2026-10",
            confidence: "reported",
        },
    },
    {
        id: "magreesource",
        name: "MagREEsource",
        segment: "magnet",
        country: "FR",
        hq: "Noyarey",
        rounds: [
            {
                label: "Series A",
                amount: usd(
                    27e6,
                    "2025-07",
                    ["siliconcanals-magreesource-2025"],
                    "EUR 23M at about 1.17 USD per EUR.",
                ),
                lead: "Bpifrance (SPI 2)",
            },
        ],
        floor: true,
        note: "NdFeB magnets made from recycled magnet scrap near Grenoble.",
    },
    {
        id: "reecycle",
        name: "REEcycle",
        segment: "recycling",
        country: "US",
        hq: "Houston, Texas",
        rounds: [
            {
                label: "Defense Production Act award",
                amount: usd(5.1e6, "2025-01", ["rr-reecycle-dod-2025"]),
            },
        ],
        floor: true,
        note: "Recovers rare earth concentrate from scrapped magnets and e-waste.",
    },
];

export function startupRaised(s: MetalStartup): number {
    return s.rounds.reduce((t, r) => t + r.amount.value, 0);
}

export function startupSources(s: MetalStartup): SourceId[] {
    return [
        ...new Set([
            ...s.rounds.flatMap((r) => r.amount.sources),
            ...(s.status?.sources ?? []),
        ]),
    ];
}

export function startupEstimated(s: MetalStartup): boolean {
    return s.rounds.some((r) => r.amount.confidence === "estimated");
}

// "$290M+": the sum, with + when some rounds are undisclosed.
export function raisedText(s: MetalStartup): string {
    const m = startupRaised(s) / 1e6;
    const body = m < 10 ? m.toFixed(1).replace(/\.0$/, "") : Math.round(m).toString();
    return `${startupEstimated(s) ? "~" : ""}$${body}M${s.floor ? "+" : ""}`;
}
