import { type GeoProjection, geoMercator, geoPath } from "d3-geo";
import { type MapPin, sitePins } from "../map";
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

export interface RegionMapView {
    projection: GeoProjection;
    width: number;
    height: number;
}

function corners([w, s, e, n]: Bbox) {
    return {
        type: "MultiPoint" as const,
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

// Height follows the box's shape, clamped so a tall region still fits a screen.
export function regionMapView(r: MetalRegion): RegionMapView {
    const box = corners(REGION_BBOX[r.slug] ?? [-180, -60, 180, 75]);
    const probe = geoMercator().fitWidth(REGION_MAP_WIDTH - 2 * PAD, box);
    const [[, y0], [, y1]] = geoPath(probe).bounds(box);
    const height = Math.round(Math.min(560, Math.max(340, y1 - y0 + 2 * PAD)));
    const projection = geoMercator().fitExtent(
        [
            [PAD, PAD],
            [REGION_MAP_WIDTH - PAD, height - PAD],
        ],
        box,
    );
    return { projection, width: REGION_MAP_WIDTH, height };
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
