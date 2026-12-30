import type { SourceId, Sourced } from "../sourced";

// Inputs of /idiot that the site did not already hold. Joint prices, metal
// content and margins come from ../bom and are never repeated here.

const reported = (
    value: number,
    unit: string,
    source: SourceId,
    asOf: string,
    note?: string,
): Sourced<number> => ({
    value,
    unit,
    sources: [source],
    asOf,
    confidence: "reported",
    ...(note ? { note } : {}),
});

const estimated = (
    value: number,
    unit: string,
    sources: SourceId[],
    asOf: string,
    note: string,
    range?: [number, number],
): Sourced<number> => ({
    value,
    unit,
    sources,
    asOf,
    confidence: "estimated",
    note,
    ...(range ? { range } : {}),
});

export const IDIOT_AS_OF = "2026-12-30";

// Where the term is credited.
export const TERM_SOURCE: { asOf: string; sources: SourceId[] } = {
    asOf: IDIOT_AS_OF,
    sources: ["youtube-musk-idiot-index"],
};

// ---- One flexspline: the 50 mm steel cup of a strain-wave gear ----------

const BMG = "scirep-bmg-flexspline-2016";

export const CUP = {
    billetG: reported(463, "g", BMG, "2016", "Steel billet for a 50 mm flexspline."),
    partG: reported(28, "g", BMG, "2016", "Finished 50 mm flexspline."),
    cutUsd: estimated(
        300,
        "USD",
        [BMG],
        "2016",
        "The paper's estimate for a machined steel flexspline, taken as the same at every volume.",
    ),
    castUsd: estimated(
        94,
        "USD",
        [BMG],
        "2016",
        "The paper's estimate from a moulding firm for a cast metallic glass flexspline at 10,000 units. Life against steel was not yet proven.",
    ),
    castOneUsd: estimated(
        20000,
        "USD",
        [BMG],
        "2016",
        "The same cast part when only one is made: the mould is the cost.",
    ),
};

// ---- Magnets -------------------------------------------------------------

const FESSLER = "ornl-fessler-magnets-2011";
const AMES = "ames-ipm-cost-2008";
const TABLE_NOTE =
    "Cost build-up for one kilogram of sintered 38UH magnet at April 2009 metal prices.";

// US$ per kg after each step.
export const MAGNET_2009 = {
    raw: estimated(17.57, "USD/kg", [FESSLER], "2009-04", TABLE_NOTE),
    alloying: estimated(
        5,
        "USD/kg",
        [FESSLER],
        "2009-04",
        `${TABLE_NOTE} Added by melting.`,
    ),
    price: estimated(
        48.79,
        "USD/kg",
        [FESSLER],
        "2009-04",
        `${TABLE_NOTE} With a 40% margin.`,
    ),
    cost: estimated(
        29.27,
        "USD/kg",
        [FESSLER],
        "2009-04",
        `${TABLE_NOTE} Before margin.`,
    ),
};

const AMES_NOTE =
    "Magnets for one car motor, quoted at 7.2 million pieces, or 200,000 motors, a year.";
export const MAGNET_SET_2008 = {
    cutRaw: estimated(14.18, "USD", [AMES], "2008", AMES_NOTE),
    cutPrice: estimated(59.26, "USD", [AMES], "2008", `${AMES_NOTE} 36 cut pieces.`),
    mouldedRaw: estimated(17.06, "USD", [AMES], "2008", AMES_NOTE),
    mouldedPrice: estimated(
        54.45,
        "USD",
        [AMES],
        "2008",
        `${AMES_NOTE} 12 moulded pieces.`,
    ),
};

// ---- A car motor: the 50 kW motor of the 2004 Toyota Prius ---------------

const PRIUS = "ornl-prius-motor-2004";
const USGS = "usgs-metal-prices-2010";
const lb = (value: number, what: string) =>
    estimated(
        value,
        "lb",
        [PRIUS],
        "2004",
        `${what}, from a cost study of the 2004 Prius motor.`,
    );

export const CAR_MOTOR = {
    price: estimated(
        432,
        "USD",
        [PRIUS],
        "2004",
        "What the car maker would pay, estimated bottom up for a large motor plant, with a 10% profit.",
    ),
    magnetLb: lb(2.2, "Magnets"),
    // Both lamination stacks and the shaft: 11.7 + 39.4 + 25.5.
    steelLb: lb(76.6, "Rotor and stator laminations and shaft"),
    copperLb: lb(13.2, "Copper windings"),
    housingLb: lb(16.7, "Housing, taken here as aluminium"),
};

const usgs = (value: number, unit: string, note: string) =>
    reported(value, unit, USGS, "2004", note);
export const METAL_2004 = {
    steel: usgs(0.2732, "USD/lb", "Hot-rolled steel bar, 2004 average."),
    copper: usgs(1.342, "USD/lb", "US producer copper, 2004 average."),
    aluminium: usgs(0.84, "USD/lb", "Primary aluminium, 2004 average."),
    neodymium: usgs(8.2, "USD/kg", "Neodymium metal, year end 2004, FOB China."),
    dysprosium: usgs(50, "USD/kg", "Dysprosium metal, year end 2004, FOB China."),
    cobalt: usgs(23.93, "USD/lb", "Cobalt, 2004 average."),
};

const mix = (value: number, what: string) =>
    reported(
        value,
        "fraction",
        AMES,
        "2008",
        `${what} in N30UH, a car motor magnet grade.`,
    );
export const MAGNET_MIX = {
    neodymium: mix(0.31, "Neodymium"),
    dysprosium: mix(0.045, "Dysprosium"),
    cobalt: mix(0.02, "Cobalt"),
};

// ---- How much metal each way of making a part throws away ---------------

const ALLWOOD = "royalsoc-material-efficiency-2024";
const NCU = "ncu-bearing-ring-forging-2011";
const share = estimated;

export type LossId = "cup" | "magnet" | "machined" | "bearing" | "cast" | "stamped";

export interface MetalLoss {
    id: LossId;
    // Two to five plain words.
    label: string;
    lost: Sourced<number>;
}

export const METAL_LOSSES: MetalLoss[] = [
    {
        id: "cup",
        label: "Thin steel gear cup, cut from a block",
        lost: {
            ...share(
                (463 - 28) / 463,
                "fraction",
                [BMG],
                "2016",
                "463 g of steel in, 28 g out, for a 50 mm flexspline.",
            ),
            confidence: "modeled",
        },
    },
    {
        id: "machined",
        label: "Parts cut from bar or block",
        lost: share(
            0.4,
            "fraction",
            [ALLWOOD],
            "2024",
            "The authors assume 60% of the metal ends up in a machined part, give or take 25 points. They call it highly uncertain.",
            [0.15, 0.65],
        ),
    },
    {
        id: "bearing",
        label: "Bearing rings, turned",
        lost: share(0.35, "fraction", [NCU], "2011", "Rings turned from bar or tube."),
    },
    {
        id: "cast",
        label: "Cast housings",
        lost: share(
            0.33,
            "fraction",
            [ALLWOOD],
            "2024",
            "Aluminium foundry castings, all industries. Most of it is melted again.",
        ),
    },
    {
        id: "magnet",
        label: "Magnets, ground to shape",
        lost: share(
            0.25,
            "fraction",
            ["doe-magnet-deep-dive-2022", "uspto-us11373802-machining"],
            "2022",
            "Middle of the 60% to 90% first-pass yield the US Department of Energy gives; a patent gives 55% to 75%.",
            [0.1, 0.45],
        ),
    },
    {
        id: "stamped",
        label: "Motor steel, stamped from sheet",
        lost: share(
            0.22,
            "fraction",
            [ALLWOOD],
            "2024",
            "Stamping sheet metal in general. We found no open figure for motor steel alone.",
        ),
    },
];

// Rings forged and cold rolled instead of turned.
export const RING_ROLLED_LOST = estimated(
    0.07,
    "fraction",
    [NCU],
    "2011",
    "The same rings, forged and then cold rolled.",
);

const SWARF = "osti-magnet-swarf-tea";
export const SWARF_RECOVERY = estimated(
    0.97,
    "fraction",
    [SWARF],
    "2021",
    "Rare earths recovered from magnet grinding waste, projected from laboratory work.",
);
