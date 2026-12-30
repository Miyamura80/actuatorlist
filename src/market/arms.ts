import { ARMS } from "./ai-robotics";
import {
    FLOW_VIEWS,
    type FlowView,
    HUMANOID_JOINTS,
    dollarTotal,
    jointTotal,
} from "./flows";
import { FACTORY_PRICE, humanoidPrice, jointUsd } from "./prices";

// Robot arms against humanoids, and how many of the arms would have to run AI
// for those alone to pass each humanoid forecast.

export type ArmMetric = "usd" | "joints";

export function armsTotal(view: FlowView, metric: ArmMetric): number {
    const total = metric === "usd" ? dollarTotal : jointTotal;
    return ARMS.reduce((s, r) => s + (total(view, r) ?? 0), 0);
}

export function humanoidTotal(view: FlowView, metric: ArmMetric): number {
    return (metric === "usd" ? dollarTotal : jointTotal)(view, "humanoid") ?? 0;
}

// The share of arms that puts them level with this view's humanoids. Above 1,
// not even all of them would do.
export const armShareNeeded = (view: FlowView, metric: ArmMetric): number =>
    humanoidTotal(view, metric) / armsTotal(view, metric);

// Every 2030 view: the arms are the same in each, only the humanoids differ.
export const ARM_RACE: readonly FlowView[] = FLOW_VIEWS.filter((v) => v.projected);

export const armsAhead = (metric: ArmMetric): number =>
    ARM_RACE.filter((v) => armShareNeeded(v, metric) < 1).length;

export const ARM_SHARE_NOTE =
    "Nobody publishes the share of robot arms that run AI. It is yours to set, not a forecast.";

// Dollars lean towards arms, and by how much is worth saying next to them.
export const ARM_PRICE_NOTE = `Dollars favor arms: an arm joint is ${jointUsd(FACTORY_PRICE.usd ?? 0)} at list price, a humanoid joint ${jointUsd(humanoidPrice(HUMANOID_JOINTS).usd ?? 0)} at a 2030 parts cost.`;
