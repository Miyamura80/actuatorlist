import { ARMS } from "./ai-robotics";
import {
    ARM_FORECASTS,
    FLOW_VIEWS,
    type FlowView,
    HUMANOID_JOINTS,
    MIDDLE_VIEW,
    dollarTotal,
    jointTotal,
} from "./flows";
import { FACTORY_PRICE, humanoidPrice, jointUsd } from "./prices";
import type { MarketSourceId } from "./sources";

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

export interface RangePoint {
    publisher: string;
    year: number;
    robots: number;
    amount: number;
    sources: readonly MarketSourceId[];
}

// Every arm forecast in this metric. All arms have the same joints and price,
// so an amount scales with the robots.
export function armRange(metric: ArmMetric): RangePoint[] {
    const robots = ARMS.reduce(
        (s, r) => s + (MIDDLE_VIEW.inputs.find((i) => i.robot === r)?.units ?? 0),
        0,
    );
    const each = armsTotal(MIDDLE_VIEW, metric) / robots;
    return ARM_FORECASTS.map((f) => ({
        publisher: f.publisher,
        year: f.year,
        robots: f.units,
        amount: f.units * each,
        sources: f.sources,
    }));
}

export const humanoidRange = (metric: ArmMetric): RangePoint[] =>
    ARM_RACE.map((v) => {
        const input = v.inputs.find((i) => i.robot === "humanoid");
        return {
            publisher: v.publisher,
            year: v.year,
            robots: input?.units ?? 0,
            amount: humanoidTotal(v, metric),
            sources: input?.sources.filter((s) => s !== "own-humanoids") ?? [],
        };
    });

export const ARM_RANGE_NOTE =
    "The arm forecasts start from different counts: IFR's is for 2029, and ABI Research made its in early 2025 from a lower base.";

export const ARM_SHARE_NOTE =
    "Nobody publishes the share of robot arms that run AI. It is yours to set, not a forecast.";

// Dollars lean towards arms, and by how much is worth saying next to them.
export const ARM_PRICE_NOTE = `Dollars favor arms: an arm joint is ${jointUsd(FACTORY_PRICE.usd ?? 0)} at list price, a humanoid joint ${jointUsd(humanoidPrice(HUMANOID_JOINTS).usd ?? 0)} at a 2030 parts cost.`;
