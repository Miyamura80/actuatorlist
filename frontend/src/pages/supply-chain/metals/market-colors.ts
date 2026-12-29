import type { MetalId } from "../../../../../src/supply-chain/metals/elements";

// One hue per metal and per end use across /metals/market. Nd, Dy and Co keep
// the hues they have on /metals; robots take the site's cyan.

export const METAL_COLOR: Record<MetalId, string> = {
    nd: "#4dabf7",
    pr: "#4dabf7",
    dy: "#ff922b",
    tb: "#ffe066",
    sm: "#51cf66",
    co: "#9775fa",
};

export const USE_COLOR: Record<string, string> = {
    ev: "#4dabf7",
    wind: "#66d9e8",
    onshore: "#66d9e8",
    offshore: "#66d9e8",
    electronics: "#ffb547",
    industrial: "#9775fa",
    "car-motors": "#ff6b9a",
    ebikes: "#51cf66",
    tools: "#51cf66",
    "bonded-uses": "#9ba4a6",
    "industrial-robots": "#c3fffd",
    "service-robots": "#c3fffd",
    co: METAL_COLOR.co,
    ndpr: METAL_COLOR.nd,
    dy: METAL_COLOR.dy,
    tb: METAL_COLOR.tb,
};
