import { formatValue } from "../../../../../src/supply-chain/format";
import { MAGNET_YEARS } from "../../../../../src/supply-chain/metals/demand";
import type { Metric } from "../../../../../src/supply-chain/metals/demand-value";

// One switch for the whole page: dollars first, tonnes second.
export const METRICS: readonly { id: Metric; label: string }[] = [
    { id: "usd", label: "Dollars" },
    { id: "t", label: "Tonnes" },
];

export const amountText = (metric: Metric, v: number) => formatValue(v, metric === "usd" ? "USD" : "t");

// Both numbers, the chosen one first.
export function both(metric: Metric, usd: number, t: number): [string, string] {
    const pair: [string, string] = [amountText("usd", usd), amountText("t", t)];
    return metric === "usd" ? pair : [pair[1], pair[0]];
}

// Long names would run into their neighbours in the narrow yearly charts.
export const shortUse = (label: string) => label.replace("Consumer electronics", "Electronics");
export const yearLabel = (y: number) => (y === MAGNET_YEARS[0] ? String(y) : `${y} projected`);
