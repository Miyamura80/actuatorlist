import { BLANK_USD_KG } from "../bom/make";
import type { Sourced } from "../sourced";
import {
    MAGNET_APPLICATIONS,
    MAGNET_YEARS,
    METAL_TONNES_2024,
    METAL_USES,
    METAL_VALUE_2024,
    type MagnetApplication,
    type MagnetYear,
    type MetalUse,
    ND_BY_USE,
    ROBOT_NDPR,
    type RobotDemand,
    type TreemapSlice,
    atPrice,
    price2024,
    roundUsd,
} from "./demand";
import type { MetalId } from "./elements";

// /metals/market in dollars: the published tonnes and shares of demand.ts at
// one constant price each. Everything here is our estimate, never a
// publisher's forecast; the published figure stays beside it on the page.

// The page's one switch: dollars unless a reader asks for tonnes.
export type Metric = "usd" | "t";

// ----------------------------------------------------------- metals by use

// Nd and Pr are priced and sold together; samarium has no published tonnage.
export type FlowMetal = "ndpr" | "dy" | "tb" | "co" | "sm";

export interface MetalFlow {
    metal: FlowMetal;
    use: MetalUse;
    share: Sourced<number>;
    // Undefined when nothing prices the metal; the tonnes behind it, likewise.
    usd?: number;
    t?: number;
}

const FLOW_METAL: Partial<Record<MetalId, FlowMetal>> = {
    nd: "ndpr",
    pr: "ndpr",
    dy: "dy",
    tb: "tb",
    co: "co",
    sm: "sm",
};
export const flowMetal = (id: MetalId): FlowMetal => FLOW_METAL[id] ?? "ndpr";

export const METAL_USD: Partial<Record<FlowMetal, Sourced<number>>> =
    Object.fromEntries(METAL_VALUE_2024.map((s) => [s.id, s.value]));

export const METAL_FLOWS: readonly MetalFlow[] = METAL_USES.flatMap((m) => {
    const metal = flowMetal(m.metal);
    const total = METAL_USD[metal]?.value;
    return m.shares.map((s) => ({
        metal,
        use: s.use,
        share: s.share,
        ...(total === undefined
            ? {}
            : {
                  usd: roundUsd(total * s.share.value),
                  t: (METAL_TONNES_2024[metal]?.value ?? 0) * s.share.value,
              }),
    }));
});

// Every priced metal together, in each measure.
export const FLOW_TOTAL: Record<Metric, number> = {
    usd: METAL_VALUE_2024.reduce((t, s) => t + s.value.value, 0),
    t: Object.values(METAL_TONNES_2024).reduce((t, s) => t + s.value, 0),
};

export const METAL_FLOW_NOTES: readonly string[] = [
    "Our estimate: metal sold worldwide in 2024, at that year's average price, times the share each use takes.",
    "Shares are older or narrower than the values. Rare earths: EU end uses, 2016 to 2020. Cobalt: world, 2025.",
    "Samarium is hatched and not priced: no open source gives its tonnes. The width of its band means nothing.",
];

// -------------------------------------------------------------- magnets by use

const [BLANK_LOW, BLANK_HIGH] = BLANK_USD_KG;

// The one magnet price the site cites, also used on /bom.
export const MAGNET_PRICE: Sourced<number> = {
    value: (BLANK_LOW + BLANK_HIGH) / 2,
    unit: "USD/kg",
    range: [BLANK_LOW, BLANK_HIGH],
    sources: ["smm-ndfeb-blank-2026-08"],
    asOf: "2026-08",
    confidence: "estimated",
    note: "Middle of SMM's quote for an uncut, uncoated N52 block with no dysprosium. Finished magnets cost more.",
};

export const magnetUsd = (a: MagnetApplication, year: MagnetYear): Sourced<number> =>
    atPrice(a.tonnes[year], MAGNET_PRICE, "August 2026 prices");

export interface MagnetTotal {
    year: MagnetYear;
    tonnes: number;
    usd: number;
}

export const MAGNET_TOTALS: readonly MagnetTotal[] = MAGNET_YEARS.map((year) => {
    const tonnes = MAGNET_APPLICATIONS.reduce((t, a) => t + a.tonnes[year].value, 0);
    return { year, tonnes, usd: tonnes * 1000 * MAGNET_PRICE.value };
});

export const MAGNET_USD_NOTES: readonly string[] = [
    `Our estimate: US Department of Energy tonnes times $${MAGNET_PRICE.value.toFixed(1)}/kg, one August 2026 price held for every year.`,
    "That price is for uncut magnet block. Finished magnets cost more, so these totals run low and do not compare with the $22B of magnet sales above.",
    "2030 and 2050 are the department's high-growth case, published in 2022. Robots have no line of their own in it.",
];

// ----------------------------------------------------------- robots, neodymium

export interface RobotValue extends RobotDemand {
    usd: Sourced<number>;
}

// Rows on an oxide basis are priced as they stand; the rest are element.
export const ROBOT_VALUES: readonly RobotValue[] = ROBOT_NDPR.map((r) => ({
    ...r,
    usd: atPrice(
        r.value,
        price2024("ndpr-oxide"),
        "2024 prices",
        !r.basis.includes("oxide"),
    ),
}));

// Average shares over 2020 to 2050, applied to one 2024 year of Nd and Pr.
export const ND_USE_VALUE: readonly (TreemapSlice & { share: number })[] =
    ND_BY_USE.map((s) => {
        const year = METAL_USD.ndpr as Sourced<number>;
        const usd = year.value * s.value.value;
        return {
            ...s,
            share: s.value.value,
            value: {
                value: roundUsd(usd),
                unit: "USD",
                sources: [...new Set([...s.value.sources, ...year.sources])],
                asOf: "2024 prices",
                confidence: "modeled",
                note: `Our estimate: ${Math.round(s.value.value * 100)}% of $${(year.value / 1e9).toFixed(2)}B.`,
            },
        };
    });
