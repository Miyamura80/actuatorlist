import type { MapPin } from "../map";
import { sitePins } from "../map-pins";
import { type MetalRegion, regionSites } from "./regions";

// The map at the top of /metals/<region>: Mercator fitted to the region's
// box, shared by the server-rendered picture and the browser map so nothing
// jumps when React takes over.

// [west, south, east, north] in degrees.
export type Bbox = readonly [number, number, number, number];

// Framed on the land and the sites, not every territory: the US box is the
// lower 48 (no site sits in Alaska or Hawaii) and Europe's leaves out most of
// Greenland, which holds no site.
export const REGION_BBOX: Record<string, Bbox> = {
    us: [-125, 24, -66, 50],
    china: [73, 17, 135, 54],
    japan: [128, 30, 146, 46],
    europe: [-25, 34, 35, 71],
    india: [67, 6, 98, 36],
    seasia: [92, -11, 141, 29],
};

export const REGION_MAP_WIDTH = 960;
const PAD = 16;

// What both the server picture and the browser map fit their own Mercator
// projection to. Pure math here, so this module needs no d3 and the browser
// bundle resolves d3-geo from its own dependencies.
export interface RegionMapFrame {
    // GeoJSON points at the box's corners and edge midpoints.
    box: { type: "MultiPoint"; coordinates: [number, number][] };
    width: number;
    height: number;
    pad: number;
}

function corners([w, s, e, n]: Bbox): RegionMapFrame["box"] {
    return {
        type: "MultiPoint",
        coordinates: [
            [w, s],
            [e, s],
            [e, n],
            [w, n],
            [(w + e) / 2, s],
            [(w + e) / 2, n],
        ],
    };
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));

// Height follows the box's shape at the full width, clamped so a tall region
// still fits a screen.
export function regionMapFrame(r: MetalRegion): RegionMapFrame {
    const bbox = REGION_BBOX[r.slug] ?? [-180, -60, 180, 75];
    const [w, s, e, n] = bbox;
    const scale = (REGION_MAP_WIDTH - 2 * PAD) / rad(e - w);
    const tall = scale * (mercY(n) - mercY(s));
    const height = Math.round(Math.min(560, Math.max(340, tall + 2 * PAD)));
    return { box: corners(bbox), width: REGION_MAP_WIDTH, height, pad: PAD };
}

export const regionMapLabel = (r: MetalRegion) =>
    `${r.name}: rare earth mines, separation, metal and magnet plants`;

export function regionPins(r: MetalRegion): MapPin[] {
    return sitePins(regionSites(r));
}

// Top of the browser map's five-step scale for the region shade: a member's
// 1 lands on the middle step, a muted fill that keeps the pins readable and
// matches the server picture's third ramp colour.
export const REGION_SHADE_MAX = 2.5;

// 1 for each member country, to shade the region on the map.
export function regionShade(r: MetalRegion): Record<string, number> {
    return Object.fromEntries(r.countries.map((c) => [c, 1]));
}
