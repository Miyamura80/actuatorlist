import type { MarketPoint, MarketSeries } from "../../market/types";
import { formatValue } from "../format";
import type { Confidence, SourceId, Sourced } from "../sourced";
import type { MetalId } from "./elements";
import { getSeries } from "./prices";

// /metals/market: how big the magnet metal and magnet markets are, where
// forecasters see them going and what the metals end up in. Published figures
// are Sourced values; anything computed here is "modeled" and says how.

export const METAL_MARKET_PATH = "/metals/market";
export const METAL_MARKET_AS_OF = "December 2026";

const IEA: SourceId[] = ["iea-ree-pathways-2026"];
const DOE: SourceId[] = ["doe-magnet-deep-dive-2022"];
const EU: SourceId[] = ["scrreen-ree-2023"];
const MDPI: SourceId[] = ["mdpi-ndfeb-uses-2023"];
const COBALT: SourceId[] = ["vester-cobalt-uses-2026"];
const COBALT_2024: SourceId[] = ["mining-cobalt-demand-2025"];
const MCKINSEY: SourceId[] = ["mining-mckinsey-ree-2025"];
const ADAMAS_2023: SourceId[] = ["mining-adamas-magnets-2023"];
const ADAMAS_2024: SourceId[] = ["adamas-magnet-outlook-2024"];
const MNM: SourceId[] = ["mnm-ree-magnets-2025"];
const FAI: SourceId[] = ["fai-robot-magnets-2026"];

function fig(
    value: number,
    unit: string,
    sources: SourceId[],
    asOf: string,
    note?: string,
    confidence: Confidence = "estimated",
): Sourced<number> {
    const method =
        note ?? (confidence === "estimated" ? "The source's own estimate." : "");
    return {
        value,
        unit,
        sources,
        asOf,
        confidence,
        ...(method ? { note: method } : {}),
    };
}

const KT = 1e3;
const BN = 1e9;

// ------------------------------------------------------------ tonnes to dollars

// The IEA puts 1 kg of magnet rare earth oxide at 0.86 to 0.87 kg of element.
const ELEMENT_PER_OXIDE = 0.865;

export function price2024(id: string): Sourced<number> {
    const p = getSeries(id)?.points.find((x) => x.date === "2024");
    if (!p) throw new Error(`no 2024 price for ${id}`);
    return p.value;
}

// Converted dollars to the nearest $10M, or $1M for the small ones.
export const usdStep = (usd: number) => (usd < 2e8 ? 1e6 : 1e7);
export const roundUsd = (usd: number) => Math.round(usd / usdStep(usd)) * usdStep(usd);

// Tonnes times one price. `toOxide` turns tonnes of element into the oxide
// the price is quoted for.
export function atPrice(
    tonnes: Sourced<number>,
    price: Sourced<number>,
    asOf: string,
    toOxide = false,
): Sourced<number> {
    const kg = (tonnes.value * 1000) / (toOxide ? ELEMENT_PER_OXIDE : 1);
    const usd = kg * price.value;
    const how = toOxide ? ` / ${ELEMENT_PER_OXIDE} (element to oxide)` : "";
    return fig(
        roundUsd(usd),
        "USD",
        [...new Set([...tonnes.sources, ...(toOxide ? IEA : []), ...price.sources])],
        asOf,
        `Our estimate: ${Number((tonnes.value / KT).toFixed(3))} kt${how} x $${price.value.toFixed(price.value < 100 ? 1 : 0)}/kg, to the nearest $${usdStep(usd) / 1e6}M.`,
        "modeled",
    );
}

// Tonnes of element as the oxide they come from, so they can sit beside
// figures published as oxide.
export function asOxide(tonnes: Sourced<number>): Sourced<number> {
    const oxide = tonnes.value / ELEMENT_PER_OXIDE;
    return fig(
        oxide,
        "t",
        [...new Set([...tonnes.sources, ...IEA])],
        tonnes.asOf,
        `Our estimate: ${formatValue(tonnes.value, "t")} of element / ${ELEMENT_PER_OXIDE} = ${formatValue(oxide, "t")} of oxide.`,
        "modeled",
    );
}

// ---------------------------------------------------------------- size today

export const MARKET_SIZE = {
    reeValue: fig(
        6.4 * BN,
        "USD",
        IEA,
        "2024",
        "The report gives this figure once for all rare earths and once for the four magnet rare earths.",
    ),
    reeVolume: fig(194 * KT, "t", IEA, "2024", "All rare earths, element content."),
    magnetValueShare: fig(0.96, "fraction", IEA, "2024"),
    magnetVolumeShare: fig(0.5, "fraction", IEA, "2024", "Given as around half."),
    magnetValue: fig(
        21.98 * BN,
        "USD",
        MNM,
        "2025",
        "NdFeB and SmCo magnets, forecast base year.",
    ),
    magnetVolume: fig(
        119.2 * KT,
        "t",
        DOE,
        "2020",
        "NdFeB magnets contained in products sold, magnet weight.",
    ),
    cobaltVolume: fig(276 * KT, "t", COBALT, "2025", "Cobalt content, all uses."),
} as const;

// ------------------------------------------------------------- the 2024 metals

const NDPR_2024 = fig(87 * KT, "t", FAI, "2024", "Nd and Pr sold, citing the IEA.");
const DY_2024 = fig(2.7 * KT, "t", FAI, "2024", "Citing the IEA.");
const TB_2024 = fig(0.8 * KT, "t", FAI, "2024", "Citing the IEA.");

export const MAGNET_REE_2024: Sourced<number> = fig(
    NDPR_2024.value + DY_2024.value + TB_2024.value,
    "t",
    FAI,
    "2024",
    "Our sum: 87 kt NdPr + 2.7 kt Dy + 0.8 kt Tb.",
    "modeled",
);

// ---------------------------------------------------------------- projections

interface Dated {
    year: number;
    kind: MarketPoint["kind"];
    value: Sourced<number>;
}

export interface DemandSeries extends Omit<MarketSeries, "points" | "sources"> {
    points: readonly Dated[];
}

export interface DemandView {
    id: string;
    label: string;
    // Metals and magnets are different markets, so they never share a chart.
    group: "metals" | "magnets";
    title: string;
    series: readonly DemandSeries[];
    note?: string;
}

const at = (
    year: number,
    kind: MarketPoint["kind"],
    value: Sourced<number>,
): Dated => ({ year, kind, value });

const COBALT_IEA = {
    2025: fig(259 * KT, "t", COBALT, "2025"),
    2040: fig(343 * KT, "t", COBALT, "2026"),
    2050: fig(401 * KT, "t", COBALT, "2026"),
} as const;

// Tonnes of cobalt at the 2024 average price, whatever the year.
function cobaltUsd(tonnes: Sourced<number>): Sourced<number> {
    return atPrice(tonnes, price2024("co-metal"), "2024 prices");
}

// Dollars first in each group: the first view is the one a chart opens on.
export const DEMAND_VIEWS: readonly DemandView[] = [
    {
        id: "ree-value",
        label: "Rare earths",
        group: "metals",
        title: "Value of magnet rare earth oxides consumed",
        note: "Same firm, one edition apart: the later one starts and ends lower.",
        series: [
            {
                id: "adamas-2023",
                label: "Adamas, 2023 edition",
                unit: "USD",
                scope: "Magnet rare earth oxides consumed.",
                published: "2023-05",
                points: [
                    at(2023, "estimate", fig(10.8 * BN, "USD", ADAMAS_2023, "2023")),
                    at(
                        2040,
                        "projection",
                        fig(56.7 * BN, "USD", ADAMAS_2023, "2023-05"),
                    ),
                ],
            },
            {
                id: "adamas-2024",
                label: "Adamas, 2024 edition",
                unit: "USD",
                scope: "Magnet rare earth oxides consumed.",
                published: "2024-08",
                points: [
                    at(2024, "estimate", fig(7.8 * BN, "USD", ADAMAS_2024, "2024")),
                    at(
                        2040,
                        "projection",
                        fig(44.1 * BN, "USD", ADAMAS_2024, "2024-08"),
                    ),
                ],
            },
        ],
    },
    {
        id: "cobalt-value",
        label: "Cobalt",
        group: "metals",
        title: "Cobalt demand at 2024 prices",
        note: "Our estimate: published tonnes times the 2024 average price, held constant. A price forecast is not included.",
        series: [
            {
                id: "iea-cobalt-usd",
                label: "On IEA tonnes",
                unit: "USD",
                scope: "All uses. IEA tonnes on today's policies.",
                own: true,
                points: [
                    at(2025, "estimate", cobaltUsd(COBALT_IEA[2025])),
                    at(2040, "projection", cobaltUsd(COBALT_IEA[2040])),
                    at(2050, "projection", cobaltUsd(COBALT_IEA[2050])),
                ],
            },
            {
                id: "cobalt-institute-usd",
                label: "On Cobalt Institute tonnes",
                unit: "USD",
                scope: "All uses.",
                own: true,
                points: [at(2025, "estimate", cobaltUsd(MARKET_SIZE.cobaltVolume))],
            },
        ],
    },
    {
        id: "ree-tonnes",
        label: "Rare earths",
        group: "metals",
        title: "Demand for the magnet rare earths",
        series: [
            {
                id: "iea-steps",
                label: "IEA, today's policies",
                unit: "t",
                scope: "Nd, Pr, Dy and Tb in all uses, element content.",
                published: "2026-04",
                points: [
                    at(
                        2030,
                        "projection",
                        fig(
                            120 * KT,
                            "t",
                            IEA,
                            "2026-04",
                            "Printed as crossing 120 kt.",
                        ),
                    ),
                    at(2050, "projection", fig(175 * KT, "t", IEA, "2026-04")),
                ],
            },
            {
                id: "mckinsey",
                label: "McKinsey",
                unit: "t",
                scope: "Magnetic rare earths; oxide or metal basis not stated.",
                published: "2025-07",
                points: [
                    at(2022, "estimate", fig(59 * KT, "t", MCKINSEY, "2022")),
                    at(2035, "projection", fig(176 * KT, "t", MCKINSEY, "2025-07")),
                ],
            },
            {
                id: "sold-2024",
                label: "Sold in 2024",
                unit: "t",
                scope: "Our sum of three published IEA tonnages: 87 kt Nd and Pr, 2.7 kt Dy and 0.8 kt Tb.",
                own: true,
                points: [at(2024, "estimate", MAGNET_REE_2024)],
            },
        ],
    },
    {
        id: "cobalt-tonnes",
        label: "Cobalt",
        group: "metals",
        title: "Cobalt demand",
        note: "Batteries take about three quarters of this; magnets are not itemised.",
        series: [
            {
                id: "iea-cobalt",
                label: "IEA, today's policies",
                unit: "t",
                scope: "All uses, cobalt content.",
                published: "2026",
                points: [
                    at(2025, "estimate", COBALT_IEA[2025]),
                    at(2040, "projection", COBALT_IEA[2040]),
                    at(2050, "projection", COBALT_IEA[2050]),
                ],
            },
            {
                id: "cobalt-institute",
                label: "Cobalt Institute",
                unit: "t",
                scope: "All uses, cobalt content.",
                published: "2026",
                points: [at(2025, "estimate", MARKET_SIZE.cobaltVolume)],
            },
        ],
    },
    {
        id: "magnet-value",
        label: "Magnets",
        group: "magnets",
        title: "Rare earth magnet sales",
        series: [
            {
                id: "mnm",
                label: "MarketsandMarkets",
                unit: "USD",
                scope: "NdFeB and SmCo magnets.",
                published: "2025-12",
                points: [
                    at(2025, "estimate", MARKET_SIZE.magnetValue),
                    at(2030, "projection", fig(30.01 * BN, "USD", MNM, "2025-12")),
                ],
            },
        ],
    },
    {
        id: "magnet-tonnes",
        label: "Magnets",
        group: "magnets",
        title: "NdFeB magnets in products sold",
        note: "A high-growth case that assumes fast decarbonisation.",
        series: [
            {
                id: "doe-high",
                label: "US DOE, high growth",
                unit: "t",
                scope: "NdFeB only, magnet weight.",
                published: "2022-02",
                points: [
                    at(2020, "estimate", MARKET_SIZE.magnetVolume),
                    at(2030, "projection", fig(387 * KT, "t", DOE, "2022-02")),
                    at(2050, "projection", fig(753.2 * KT, "t", DOE, "2022-02")),
                ],
            },
        ],
    },
];

export const ADAMAS_MAGNET_CAGR: Sourced<number> = fig(
    0.087,
    "fraction",
    ADAMAS_2024,
    "2024-08",
    "NdFeB demand, yearly growth 2024 to 2040.",
);

// The shared chart's shape, sources collected from the points.
export function chartSeries(s: DemandSeries): MarketSeries {
    return {
        ...s,
        sources: [...new Set(s.points.flatMap((p) => p.value.sources))],
        points: s.points.map(
            (p): MarketPoint => ({
                year: p.year,
                kind: p.kind,
                value: p.value.value,
                note: p.value.note,
            }),
        ),
    };
}

// --------------------------------------------------------------------- robots

export interface RobotDemand {
    id: string;
    label: string;
    // What the tonnes measure.
    basis: string;
    // How the source weighs them: the metal alone, or with its oxygen.
    weight: "element" | "oxide";
    robots: boolean;
    // Set when it has not happened yet.
    projected?: boolean;
    value: Sourced<number>;
}

export const ROBOT_NDPR: readonly RobotDemand[] = [
    {
        id: "robots-2020",
        label: "Robots, 2020",
        basis: "industrial and service robots",
        weight: "oxide",
        robots: true,
        value: fig(
            1213 + 323,
            "t",
            MDPI,
            "2020",
            "Our sum: 1,213 t industrial + 323 t service robots.",
            "modeled",
        ),
    },
    {
        id: "humanoids-10m",
        label: "10 million humanoids a year",
        basis: "about 0.92 kg NdPr each",
        weight: "element",
        robots: true,
        projected: true,
        value: fig(
            9 * KT,
            "t",
            FAI,
            "2026-09",
            "Bank of America's 2035 volume times the author's magnet estimate.",
        ),
    },
    {
        id: "robots-2050",
        label: "Robots, 2050",
        basis: "industrial and service robots",
        weight: "oxide",
        robots: true,
        projected: true,
        value: fig(
            21174 + 2826,
            "t",
            MDPI,
            "2023",
            "Our sum: 21,174 t industrial (10% yearly growth) + 2,826 t service robots (7.5%).",
            "modeled",
        ),
    },
    {
        id: "all-2024",
        label: "Everything, 2024",
        basis: "all NdPr sold",
        weight: "element",
        robots: false,
        value: NDPR_2024,
    },
];

// ------------------------------------------------------------- what metals do

export const USE_LABEL = {
    ndfeb: "NdFeB magnets",
    smco: "SmCo magnets",
    "ev-battery": "EV batteries",
    "device-battery": "Device batteries",
    superalloy: "Superalloys",
    lighting: "Lighting",
    other: "Other, not split",
} as const;
export type MetalUse = keyof typeof USE_LABEL;

export interface MetalUseSplit {
    metal: MetalId;
    // Whose use, and when: the splits differ in place and year.
    basis: string;
    shares: readonly { use: MetalUse; share: Sourced<number> }[];
}

const eu = (value: number, note?: string) =>
    fig(value, "fraction", EU, "2020", note, "reported");
const euRest = (value: number, note: string) =>
    fig(value, "fraction", EU, "2020", note, "modeled");
const EU_BASIS = "EU end uses, 2016 to 2020 average";

const CO_TOTAL = MARKET_SIZE.cobaltVolume.value / KT;
const co = (kt: number, arithmetic = `${kt} of ${CO_TOTAL} kt.`) =>
    fig(
        kt / CO_TOTAL,
        "fraction",
        COBALT,
        "2025",
        `Our share: ${arithmetic}`,
        "modeled",
    );

export const METAL_USES: readonly MetalUseSplit[] = [
    {
        metal: "nd",
        basis: EU_BASIS,
        shares: [
            { use: "ndfeb", share: eu(0.8) },
            {
                use: "other",
                share: euRest(
                    0.2,
                    "The remainder: 4% batteries, 3% ceramics, 2% metal and 11% the source does not itemise.",
                ),
            },
        ],
    },
    {
        metal: "dy",
        basis: EU_BASIS,
        shares: [{ use: "ndfeb", share: eu(1) }],
    },
    {
        metal: "tb",
        basis: EU_BASIS,
        shares: [
            { use: "ndfeb", share: eu(0.9) },
            { use: "lighting", share: eu(0.1) },
        ],
    },
    {
        metal: "sm",
        basis: EU_BASIS,
        shares: [
            {
                use: "smco",
                share: eu(0.97, "Magnets, taken as SmCo, their main type."),
            },
            {
                use: "other",
                share: euRest(0.03, "The remainder, medical and optical."),
            },
        ],
    },
    {
        metal: "co",
        basis: "World demand, 2025",
        shares: [
            { use: "ev-battery", share: co(113) },
            { use: "device-battery", share: co(93) },
            { use: "superalloy", share: co(20) },
            {
                use: "other",
                share: co(
                    CO_TOTAL - 113 - 93 - 20,
                    "276 less 113, 93 and 20 kt. Holds other batteries, hard metals, catalysts and all magnets, SmCo included.",
                ),
            },
        ],
    },
];

// Metals with no split of their own, and why.
export const UNSPLIT_METALS: readonly {
    metal: MetalId;
    text: string;
    sources: SourceId[];
}[] = [
    {
        metal: "pr",
        text: "Pr is sold with Nd, so the two share a band and Nd's uses. The one split we found for Pr contradicts itself.",
        sources: EU,
    },
];

export function metalUses(metal: MetalId): MetalUseSplit | undefined {
    return METAL_USES.find((m) => m.metal === metal);
}

// ---------------------------------------------------------- where magnets go

export const MAGNET_YEARS = [2020, 2030, 2050] as const;
export type MagnetYear = (typeof MAGNET_YEARS)[number];

export interface MagnetApplication {
    id: string;
    label: string;
    type: "sintered" | "bonded";
    tonnes: Record<MagnetYear, Sourced<number>>;
}

function application(
    id: string,
    label: string,
    kt: [number, number, number],
    type: MagnetApplication["type"] = "sintered",
): MagnetApplication {
    const [now, mid, late] = kt;
    return {
        id,
        label,
        type,
        tonnes: {
            2020: fig(now * KT, "t", DOE, "2020"),
            2030: fig(mid * KT, "t", DOE, "2022-02", "High-growth case."),
            2050: fig(late * KT, "t", DOE, "2022-02", "High-growth case."),
        },
    };
}

export const MAGNET_APPLICATIONS: readonly MagnetApplication[] = [
    application("wind", "Offshore wind", [16.9, 139.2, 273.7]),
    application("ev", "EV motors", [7.3, 114.1, 266]),
    application("electronics", "Consumer electronics", [35.1, 41, 65.4]),
    application("industrial", "Industrial motors", [36, 53.7, 85.7]),
    application("car-motors", "Other car motors", [9.4, 18.3, 29.3]),
    application("tools", "Power tools, e-bikes", [6.5, 9.6, 15.3]),
    application("bonded-uses", "Bonded, any use", [8, 11.1, 17.7], "bonded"),
];

// ------------------------------------------------------------------ treemaps

export interface TreemapSlice {
    id: string;
    label: string;
    // Short name for a narrow tile.
    short?: string;
    value: Sourced<number>;
    robots?: boolean;
}

function worth(
    id: string,
    label: string,
    tonnes: Sourced<number>,
    series: string,
    oxide: boolean,
): TreemapSlice {
    return { id, label, value: atPrice(tonnes, price2024(series), "2024", oxide) };
}

export const COBALT_2024_TONNES = fig(
    222 * KT,
    "t",
    COBALT_2024,
    "2024",
    "First published figure; a later edition revised 2024 upwards.",
);

// Tonnes sold times the average price of the same year.
export const METAL_VALUE_2024: readonly TreemapSlice[] = [
    worth("co", "Cobalt", COBALT_2024_TONNES, "co-metal", false),
    worth("ndpr", "Nd + Pr", NDPR_2024, "ndpr-oxide", true),
    { ...worth("dy", "Dysprosium", DY_2024, "dy-oxide", true), short: "Dy" },
    { ...worth("tb", "Terbium", TB_2024, "tb-oxide", true), short: "Tb" },
];

// The tonnes behind each of those values.
export const METAL_TONNES_2024: Record<string, Sourced<number>> = {
    co: COBALT_2024_TONNES,
    ndpr: NDPR_2024,
    dy: DY_2024,
    tb: TB_2024,
};

// Our estimate, for the size card beside its tonnes.
export const COBALT_VALUE_2024 = METAL_VALUE_2024[0]?.value as Sourced<number>;

export const magnetMetalValue2024 = (): number =>
    METAL_VALUE_2024.filter((s) => s.id !== "co").reduce(
        (t, s) => t + s.value.value,
        0,
    );

const use = (
    id: string,
    label: string,
    share: number,
    robots?: boolean,
): TreemapSlice => ({
    id,
    label,
    value: fig(
        share,
        "fraction",
        MDPI,
        "2023",
        "Share of demand summed over 2020 to 2050.",
    ),
    ...(robots ? { robots } : {}),
});

// Demand summed over 2020 to 2050, the one split that gives robots a line.
export const ND_BY_USE: readonly TreemapSlice[] = [
    use("ev", "EV motors", 0.21),
    use("industrial", "Industrial motors", 0.2),
    use("electronics", "Electronics", 0.19),
    use("onshore", "Onshore wind", 0.18),
    use("industrial-robots", "Industrial robots", 0.08, true),
    { ...use("car-motors", "Other car motors", 0.06), short: "Cars" },
    use("ebikes", "E-bikes", 0.05),
    use("offshore", "Offshore wind", 0.02),
    use("service-robots", "Service robots", 0.01, true),
];

// ------------------------------------------------- disagreements and gaps

export interface MarketNote {
    title: string;
    text: string;
    sources: SourceId[];
}

export const MARKET_DISAGREEMENTS: readonly MarketNote[] = [
    {
        title: "How much of the market is magnet metals",
        text: "The IEA puts Nd, Pr, Dy and Tb at 96% of rare earth value and about half the tonnes. McKinsey says 80% of value and 30% of tonnes.",
        sources: [...IEA, ...MCKINSEY],
    },
    {
        title: "What they are worth in 2024",
        text: "About $6.4B for the IEA, $7.8B of oxide for Adamas and $7.1B in our price times volume estimate.",
        sources: [...IEA, ...ADAMAS_2024],
    },
    {
        title: "How fast demand grows",
        text: "McKinsey reaches 176 kt in 2035; the IEA, on today's policies, needs until 2050 to reach 175 kt.",
        sources: [...MCKINSEY, ...IEA],
    },
    {
        title: "How much cobalt was used in 2025",
        text: "276 kt for the Cobalt Institute, 259 kt for the IEA.",
        sources: COBALT,
    },
];

// Shown beside both totals, because ours is higher than the IEA's wider one.
export const VALUE_BASIS =
    "The IEA's $6.4B for all rare earths is its own valuation. Our $7.08B for the four magnet rare earths multiplies 2024 tonnes by USGS average prices. The bases differ, so one total does not sit inside the other.";

export const MARKET_GAPS: readonly string[] = [
    "World NdFeB tonnage after 2020: no open source found, so the magnet tonnes start in 2020.",
    "Samarium and SmCo magnet tonnes and value for 2024: not published openly, so the diagram marks them as not priced and the treemap leaves them out.",
    "An average price for finished magnets: none on a page we could open, so magnet dollars use a price for uncut block and run low.",
    "Cobalt in magnets: inside the unsplit remainder.",
    "Robots in the DOE magnet split: it has no robotics line. The neodymium treemap does.",
];

// Every figure on the page, for the citation audit.
export const METAL_DEMAND_RECORDS = {
    size: MARKET_SIZE,
    metals2024: [NDPR_2024, DY_2024, TB_2024, COBALT_2024_TONNES],
    // cobalt-value restates the cobalt tonnes counted here at a USGS price also
    // counted here (value), so it takes no new fact from a source.
    series: DEMAND_VIEWS.filter((v) => v.id !== "cobalt-value").flatMap((v) =>
        v.series.flatMap((s) => s.points.map((p) => p.value)),
    ),
    growth: ADAMAS_MAGNET_CAGR,
    robots: ROBOT_NDPR.map((r) => r.value),
    uses: METAL_USES,
    applications: MAGNET_APPLICATIONS.map((a) => Object.values(a.tonnes)),
    value: METAL_VALUE_2024,
    ndByUse: ND_BY_USE,
};
