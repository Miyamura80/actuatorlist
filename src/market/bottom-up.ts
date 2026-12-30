import {
    CROSS_CHECK,
    HUMANOID_ACTUATOR_CHART,
    HUMANOID_SHIPMENT_CHART,
    INSTALLS,
    MARKET_SCOPES,
    unitsIn,
} from "./charts";
import {
    FLOW_VIEWS,
    type FlowView,
    HUMANOID_DESIGNS,
    HUMANOID_JOINTS,
    dollarTotal,
    jointTotal,
    scenario,
} from "./flows";
import { sizeCheck } from "./prices";
import type { MarketSourceId } from "./sources";

// The bottom-up sum: humanoids shipped in a year times the actuators in one of
// today's designs, next to what factory robots took in 2025. Robots per year
// on both sides, never robots in use.

export const BOTTOM_UP_FORMULA =
    "Humanoids shipped in a year x actuators per humanoid = actuators needed; humanoids x actuator cost per humanoid = dollars. Factory robots: robots installed x joints each, x price per joint.";

const TODAY = FLOW_VIEWS[0] as FlowView;
const factorySum = (total: (v: FlowView, r: "arm" | "cobot") => number | null) =>
    (total(TODAY, "arm") ?? 0) + (total(TODAY, "cobot") ?? 0);

export const FACTORY = {
    robots: INSTALLS.now,
    actuators: factorySum(jointTotal),
    usd: factorySum(dollarTotal),
} as const;
export const FACTORY_JOINTS_EACH = FACTORY.actuators / FACTORY.robots;

export interface BottomUp {
    humanoids: number;
    actuators: number;
    // The same robots at the fewest and the most actuators of today's designs.
    low: number;
    high: number;
    usd: number;
    timesFactory: number;
    timesFactoryUsd: number;
}

export function bottomUp(humanoids: number): BottomUp {
    const view = scenario(humanoids);
    const actuators = jointTotal(view, "humanoid");
    const usd = dollarTotal(view, "humanoid") ?? 0;
    return {
        humanoids,
        actuators,
        low: humanoids * HUMANOID_DESIGNS.low,
        high: humanoids * HUMANOID_DESIGNS.high,
        usd,
        timesFactory: actuators / FACTORY.actuators,
        timesFactoryUsd: usd / FACTORY.usd,
    };
}

// Humanoids a year at which they match factory robots.
export const OVERTAKE = {
    joints: FACTORY.actuators / HUMANOID_JOINTS,
    usd: FACTORY.usd / CROSS_CHECK.perRobot,
} as const;

export interface HumanoidPoint {
    id: string;
    publisher: string;
    year: number;
    humanoids: number;
    projected: boolean;
    sources: readonly MarketSourceId[];
}

// Every published yearly count of humanoids shipped since the 2025 view, by
// year then size. Earlier years are history, not a what-if.
export const HUMANOID_POINTS: readonly HumanoidPoint[] = HUMANOID_SHIPMENT_CHART.series
    .flatMap((s) =>
        s.points
            .filter((p) => p.year >= TODAY.year)
            .map((p) => ({
                id: `${s.id}-${p.year}`,
                publisher: s.label,
                year: p.year,
                humanoids: p.value,
                projected: p.kind === "projection",
                sources: s.sources,
            })),
    )
    .sort((a, b) => a.year - b.year || a.humanoids - b.humanoids);

// Where the slider starts: the lowest 2030 forecast.
export const DEFAULT_HUMANOIDS = Math.min(
    ...HUMANOID_POINTS.filter((p) => p.year === 2030).map((p) => p.humanoids),
);

// Slider stops: 24 even steps per tenfold from 10,000 to 10 million (the E24
// series), each published count replacing the stop nearest to it.
const E24 = [
    1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1,
    5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];
export const HUMANOID_STOPS: readonly number[] = (() => {
    const stops = [1e4, 1e5, 1e6].flatMap((d) => E24.map((e) => Math.round(e * d)));
    stops.push(1e7);
    const off = (stop: number, v: number) => Math.abs(Math.log(stop / v));
    for (const { humanoids } of HUMANOID_POINTS) {
        const near = Math.min(...stops.map((s) => off(s, humanoids)));
        stops[stops.findIndex((s) => off(s, humanoids) === near)] = humanoids;
    }
    return stops;
})();

const published2025 =
    HUMANOID_ACTUATOR_CHART.series
        .find((s) => s.id === "qyresearch")
        ?.points.find((p) => p.year === 2025)?.value ?? 0;

// Our 2025 dollars against the published sizes, for the info note.
export const SIZE_CHECK = sizeCheck(
    dollarTotal(TODAY) ?? 0,
    bottomUp(unitsIn("omdia", 2025)).usd,
    MARKET_SCOPES.find((s) => s.id === "automation")?.value ?? 0,
    published2025,
);
