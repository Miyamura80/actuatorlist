import { type FlowView, type RobotType, dollarTotal, formatCount, jointTotal, roughUsd } from "../../../../src/market";

// One choice for every estimate on the page: dollars first, joints second.
export const METRICS = [
    { id: "usd", label: "Dollars" },
    { id: "joints", label: "Joints" },
] as const;
export type Metric = (typeof METRICS)[number]["id"];

export const usdOr = (v: number | null) => (v === null ? "not priced" : roughUsd(v));
export const jointsText = (v: number) => `${formatCount(v)} joints`;

// A robot's (or the whole view's) amount in the chosen metric; null when it
// has no price.
export const amount = (view: FlowView, metric: Metric, robot?: RobotType) => (metric === "usd" ? dollarTotal(view, robot) : jointTotal(view, robot));

// Both numbers, the chosen metric first.
export function both(metric: Metric, usd: number | null, joints: number): [string, string] {
    const pair: [string, string] = [usdOr(usd), jointsText(joints)];
    return metric === "usd" ? pair : [pair[1], pair[0]];
}
