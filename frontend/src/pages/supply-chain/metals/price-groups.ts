import type { PriceSeries } from "../../../../../src/supply-chain/metals/prices";

export type Group = PriceSeries["element"];

// One colour per element on the price chart.
export const PRICE_GROUPS: { id: Group; label: string; color: string }[] = [
    { id: "nd", label: "Nd", color: "#4dabf7" },
    { id: "ndpr", label: "NdPr", color: "#99e9f2" },
    { id: "pr", label: "Pr", color: "#a9e34b" },
    { id: "dy", label: "Dy", color: "#ff922b" },
    { id: "tb", label: "Tb", color: "#f783ac" },
    { id: "sm", label: "Sm", color: "#ffd43b" },
    { id: "co", label: "Co", color: "#9775fa" },
];

export const colorOf = (g: Group) => PRICE_GROUPS.find((x) => x.id === g)?.color ?? "#8b95a1";
