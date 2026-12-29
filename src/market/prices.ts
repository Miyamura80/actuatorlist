import { ACTUATORS } from "../catalog";
import { CROSS_CHECK, INSTALLS } from "./charts";
import { FACTS } from "./facts";
import { exactUsd, roughUsd } from "./format";
import { median } from "./median";
import type { MarketSourceId } from "./sources";

// What one joint is worth, for the dollar views. Prices stay flat in every
// year and forecast: we found no sourced price path.

export interface JointPrice {
    // Null when we have no price we can defend; the robot then shows its
    // joints and "not priced", never $0.
    usd: number | null;
    note: string;
    sources: readonly MarketSourceId[];
}

const LISTED = ACTUATORS.flatMap((a) =>
    a.category === "harmonic_precision" && a.price_usd
        ? [{ usd: a.price_usd, brand: a.brand }]
        : [],
);
const BRANDS = new Set(LISTED.map((a) => a.brand)).size;

// Too few prices for more than two digits.
const FACTORY_JOINT_USD = Math.round(median(LISTED.map((a) => a.usd)) / 100) * 100;

// "2 list prices, one brand": how thin the basis is.
const BASIS = `${LISTED.length} list prices, ${BRANDS === 1 ? "one brand" : `${BRANDS} brands`}`;

export const FACTORY_PRICE: JointPrice = {
    usd: FACTORY_JOINT_USD,
    note: `About ${exactCountUsd(FACTORY_JOINT_USD)} a joint: the median strain-wave joint in our catalog (${BASIS}; volume prices are lower).`,
    sources: ["own-catalog"],
};
export const RV_NOTE =
    "RV joints have no price in our catalog, so they borrow the strain-wave price.";

export const humanoidPrice = (joints: number): JointPrice => ({
    usd: CROSS_CHECK.perRobot / joints,
    note: `${exactCountUsd(CROSS_CHECK.perRobot)} of actuators per robot, Bank of America's 2030 parts cost with hands left out, spread evenly over ${joints} joints.`,
    sources: ["bofa-physical-ai"],
});

export const unpriced = (note: string): JointPrice => ({
    usd: null,
    note: `Not priced: ${note}`,
    sources: [],
});

function exactCountUsd(v: number): string {
    return `$${Math.round(v).toLocaleString("en-US")}`;
}

// A joint price for display: "$1,400", "$340".
export const jointUsd = (v: number): string => exactCountUsd(Number(v.toPrecision(2)));

// Sanity check: six joints against the average price of a whole factory robot.
const averageRobot = FACTS.industrialRobotValue.value / INSTALLS.now;
export const PRICE_CHECK = `Six joints at ${exactCountUsd(FACTORY_JOINT_USD)} are ${Math.round(((6 * FACTORY_JOINT_USD) / averageRobot) * 100)}% of the ${exactCountUsd(Number(averageRobot.toPrecision(3)))} that the average factory robot sold for in 2025 (${exactUsd(FACTS.industrialRobotValue.value)} over ${INSTALLS.now.toLocaleString("en-US")} robots, IFR).`;

// How our 2025 dollars sit against the published sizes, gaps included.
export function sizeCheck(
    total: number,
    humanoids: number,
    wider: number,
    sales: number,
) {
    return [
        `Our 2025 total, ${roughUsd(total)}, covers factory robots and humanoids only. MarketsandMarkets put actuators for all robotics and process automation at ${exactUsd(wider)} in 2022, a much wider scope.`,
        `Humanoids alone come to ${roughUsd(humanoids)} for 2025, against the ${exactUsd(sales)} QYResearch published. We leave hands out, use a parts cost forecast for 2030 and count parts cost, not sales value. We cannot say how much of the gap each explains.`,
    ] as const;
}
