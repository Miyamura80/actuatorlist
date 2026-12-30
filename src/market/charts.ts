import { FACTS } from "./facts";
import type { MarketSourceId } from "./sources";
import type { MarketPoint, MarketSeries } from "./types";

// The /market projection charts. One series per publisher and scope.

export interface MarketChart {
    id: string;
    title: string;
    // Short name for the switch.
    tab: string;
    unit: "USD" | "units";
    log: boolean;
    // First year on the axis; years before the first figure stay empty.
    start?: number;
    note: string;
    series: readonly ActuatorMarketSeries[];
}

export interface ActuatorMarketSeries extends MarketSeries {
    sources: readonly MarketSourceId[];
}

const at = (
    year: number,
    value: number,
    kind: MarketPoint["kind"],
    note?: string,
): MarketPoint => ({ year, value, kind, ...(note ? { note } : {}) });

const HUMANOID_UNITS: readonly ActuatorMarketSeries[] = [
    {
        id: "omdia",
        label: "Omdia",
        sources: ["telecoms-omdia-2025", "agibot-omdia-2025"],
        unit: "units",
        scope: "Humanoids shipped, all sizes.",
        brief: "All sizes.",
        published: "2026-01",
        points: [
            at(2024, 2_300, "actual"),
            at(
                2025,
                13_318,
                "actual",
                "Omdia's December 2026 edition says about 15,000.",
            ),
        ],
    },
    {
        id: "sag",
        label: "Smart Analytics Global",
        sources: ["sag-humanoid-2026"],
        unit: "units",
        scope: "Humanoids shipped, bipedal and wheeled.",
        brief: "Bipedal and wheeled.",
        published: "2026-08",
        points: [
            at(2026, 60_000, "projection", 'Shipments "approach" this.'),
            at(2030, 500_000, "projection"),
        ],
    },
    {
        id: "idc",
        label: "IDC",
        sources: ["idc-humanoid-2026", "embodiedwire-forecasts"],
        unit: "units",
        scope: "Humanoids shipped, wheeled ones included. The 2030 figure is as reported by Embodied Wire.",
        brief: "Wheeled ones included; 2030 as reported by Embodied Wire.",
        points: [
            at(2025, 18_000, "actual", "Over 18,000."),
            at(
                2030,
                750_000,
                "projection",
                "Over 750,000. Replaced an April 2026 forecast of 510,000.",
            ),
        ],
    },
    {
        id: "goldman",
        label: "Goldman Sachs",
        sources: ["goldman-humanoid-2026"],
        unit: "units",
        scope: "Humanoids shipped, from news coverage of a client report.",
        brief: "From news coverage of a client report.",
        published: "2026-09",
        points: [
            at(2026, 75_000, "projection"),
            at(2030, 890_000, "projection"),
            at(2035, 6_480_000, "projection"),
        ],
    },
    {
        id: "bofa",
        label: "Bank of America",
        sources: ["bofa-physical-ai"],
        unit: "units",
        scope: "Humanoids shipped.",
        brief: "",
        published: "2026-03",
        points: [at(2030, 1_200_000, "projection")],
    },
    {
        id: "yole",
        label: "Yole Group",
        sources: ["yole-humanoid-2025"],
        unit: "units",
        scope: "Humanoids sold.",
        brief: "",
        published: "2025-11",
        points: [
            at(2030, 136_000, "projection"),
            at(2035, 2_100_000, "projection", "About 2.1 million."),
        ],
    },
];

export function unitsIn(id: string, year: number): number {
    const v = HUMANOID_UNITS.find((s) => s.id === id)?.points.find(
        (p) => p.year === year,
    )?.value;
    if (v === undefined) throw new RangeError(`no ${id} humanoid figure for ${year}`);
    return v;
}

const costPerRobot =
    FACTS.humanoidPartsCost2030.value * FACTS.humanoidActuatorShare2030.value;
const crossCheck = (id: string) => Math.round(unitsIn(id, 2030) * costPerRobot);

// Our 2030 figure: a forecast of humanoids times the actuators' share of the
// parts cost of one.
export const CROSS_CHECK = {
    perRobot: costPerRobot,
    low: crossCheck("yole"),
    mid: crossCheck("goldman"),
    high: crossCheck("bofa"),
} as const;

export const HUMANOID_ACTUATOR_CHART: MarketChart = {
    id: "humanoid-actuators",
    title: "Humanoid robot actuators, yearly sales",
    tab: "Humanoid actuators",
    unit: "USD",
    log: true,
    note: "Actuators for humanoid robots only, log scale. Count Valuates and QYResearch as one opinion: they look like two editions of one study.",
    series: [
        {
            id: "valuates",
            label: "Valuates (January 2026)",
            sources: ["valuates-humanoid"],
            unit: "USD",
            scope: "Actuators for humanoid robots only.",
            brief: "",
            published: "2026-01",
            points: [at(2024, 150e6, "estimate"), at(2031, 9.864e9, "projection")],
        },
        {
            id: "qyresearch",
            label: "QYResearch (October 2026)",
            sources: ["qyresearch-humanoid"],
            unit: "USD",
            scope: "Actuators for humanoid robots only.",
            brief: "",
            published: "2026-10",
            points: [
                at(
                    2025,
                    290e6,
                    "estimate",
                    "Likely the same study as Valuates, which files its report under a QYRE code: same makers, same 80% growth.",
                ),
                at(2032, 16.97e9, "projection"),
            ],
        },
        {
            id: "dimension",
            label: "Dimension Market Research",
            sources: ["dimension-humanoid"],
            unit: "USD",
            scope: "Actuators for humanoid robots only, hydraulic and pneumatic included.",
            brief: "Hydraulic and pneumatic included.",
            published: "2026-09",
            points: [at(2026, 396.4e6, "estimate"), at(2035, 68.9184e9, "projection")],
        },
        {
            id: "own",
            label: "Our cross-check",
            own: true,
            sources: [
                "bofa-physical-ai",
                "yole-humanoid-2025",
                "goldman-humanoid-2026",
            ],
            unit: "USD",
            scope: "Our estimate: humanoids shipped times actuator cost per robot, hands left out.",
            brief: "Humanoids shipped times actuator cost per robot, hands left out.",
            points: [
                {
                    year: 2030,
                    value: CROSS_CHECK.mid,
                    low: CROSS_CHECK.low,
                    high: CROSS_CHECK.high,
                    kind: "projection",
                    note: "890,000 robots (Goldman) at $17,000 of parts, 51% of it actuators. Range: 136,000 robots (Yole Group) to 1.2 million (Bank of America).",
                },
            ],
        },
    ],
};

export const HUMANOID_SHIPMENT_CHART: MarketChart = {
    id: "humanoids",
    title: "Humanoid robots shipped per year",
    tab: "Humanoids",
    unit: "units",
    log: true,
    start: 2024,
    note: "Whole humanoids shipped in a full year, not actuators, log scale. It starts in 2024, the first year with a count two sources agree on. Goldman's 2035 figure replaced its February 2024 forecast.",
    series: HUMANOID_UNITS,
};

export const DRIVER_CHARTS: readonly MarketChart[] = [
    {
        id: "industrial-robots",
        title: "Industrial robots installed per year",
        tab: "Factory robots",
        unit: "units",
        log: false,
        note: "Whole robots, not actuators. Cobots are included, humanoids are not.",
        series: [
            {
                id: "ifr",
                label: "International Federation of Robotics",
                sources: ["ifr-industrial-2026"],
                unit: "units",
                scope: "Industrial robots installed worldwide.",
                published: "2026-09",
                points: [
                    at(2022, 552_946, "actual"),
                    at(2025, 603_307, "actual"),
                    at(2026, 655_000, "projection"),
                    at(2029, 806_000, "projection"),
                ],
            },
        ],
    },
    {
        id: "wider-actuators",
        title: "Wider actuator markets, yearly sales",
        tab: "All actuators",
        unit: "USD",
        log: false,
        note: "Neither is a robot market: both include much else, from cars to process plants, and the two lines count different things.",
        series: [
            {
                id: "skyquest",
                label: "All actuators (SkyQuest)",
                sources: ["skyquest-actuators"],
                unit: "USD",
                scope: "Every actuator, any industry.",
                published: "2025-08",
                points: [
                    at(2024, 62.85e9, "estimate"),
                    at(2032, 109.28e9, "projection"),
                ],
            },
            {
                id: "mnm",
                label: "Robotics and automation (MarketsandMarkets)",
                sources: ["mnm-robotics-automation"],
                unit: "USD",
                scope: "Robots plus process automation. An old forecast, made in 2022.",
                published: "2022-06",
                points: [at(2022, 18.7e9, "estimate"), at(2027, 35.8e9, "projection")],
            },
        ],
    },
];

export const MARKET_CHARTS: readonly MarketChart[] = [
    HUMANOID_SHIPMENT_CHART,
    HUMANOID_ACTUATOR_CHART,
    ...DRIVER_CHARTS,
];

function point(chart: string, series: string, year: number): number {
    const v = MARKET_CHARTS.find((c) => c.id === chart)
        ?.series.find((s) => s.id === series)
        ?.points.find((p) => p.year === year)?.value;
    if (v === undefined)
        throw new RangeError(`no ${chart}/${series} point for ${year}`);
    return v;
}

export const INSTALLS = {
    now: point("industrial-robots", "ifr", 2025),
    later: point("industrial-robots", "ifr", 2029),
} as const;

export interface MarketScope {
    id: string;
    label: string;
    year: number;
    value: number;
    counts: string;
    robots: boolean;
    sources: readonly MarketSourceId[];
}

// The latest published size at each scope, widest first. Different publishers
// and years: read them side by side, never as parts of one total.
export const MARKET_SCOPES: readonly MarketScope[] = [
    {
        id: "all",
        label: "All actuators",
        year: 2024,
        value: point("wider-actuators", "skyquest", 2024),
        counts: "Any industry, cars and plant equipment included",
        robots: false,
        sources: ["skyquest-actuators"],
    },
    {
        id: "automation",
        label: "Robotics and automation actuators",
        year: 2022,
        value: point("wider-actuators", "mnm", 2022),
        counts: "Robots plus factory and process automation",
        robots: false,
        sources: ["mnm-robotics-automation"],
    },
    {
        id: "industrial-robots",
        label: "Industrial robots, whole",
        year: 2025,
        value: FACTS.industrialRobotValue.value,
        counts: "The complete robots, for scale",
        robots: false,
        sources: FACTS.industrialRobotValue.sources,
    },
    {
        id: "humanoid",
        label: "Humanoid robot actuators",
        year: 2025,
        value: point("humanoid-actuators", "qyresearch", 2025),
        counts: "The only robot-only actuator market we found a size for",
        robots: true,
        sources: ["qyresearch-humanoid"],
    },
];
