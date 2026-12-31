import {
    geoAlbersUsa,
    geoConicEqualArea,
    geoMercator,
    geoNaturalEarth1,
    geoPath,
    type GeoProjection,
} from "d3-geo";
import { type Admin1Country, WORLD_VIEW } from "../../../../src/supply-chain/map";
import { collection, type GeoFeature } from "./geo";

// Projections for the map kit. The world map is Natural Earth, Pacific
// centred; country maps are fitted to their admin-1 outlines: Albers USA
// (with the Alaska and Hawaii insets), an equal-area conic for China and
// Mercator for Japan and Korea, where it matches the maps people know.

export interface MapView {
    projection: GeoProjection;
    width: number;
    height: number;
}

// Fitted to the whole sphere, so it is known before any outline loads and
// matches the server-rendered fallback exactly.
export function worldView(): MapView {
    const { width, height, centerLon } = WORLD_VIEW;
    const projection = geoNaturalEarth1()
        .rotate([-centerLon, 0])
        .fitExtent([[4, 4], [width - 4, height - 4]], { type: "Sphere" });
    return { projection, width, height };
}

// A region page's map: Mercator fitted to the frame the server picture uses.
export function framedView(frame: { box: { type: "MultiPoint"; coordinates: [number, number][] }; width: number; height: number; pad: number }): MapView {
    const { width, height, pad } = frame;
    const projection = geoMercator().fitExtent([[pad, pad], [width - pad, height - pad]], frame.box);
    return { projection, width, height };
}

const COUNTRY_WIDTH = 800;
const PAD = 16;

export function baseProjection(code: Admin1Country): GeoProjection {
    if (code === "US") return geoAlbersUsa();
    if (code === "CN") return geoConicEqualArea().parallels([25, 47]).rotate([-105, 0]);
    if (code === "CA") return geoConicEqualArea().parallels([45, 60]).rotate([95, 0]);
    return geoMercator();
}

// Points the opening view must hold, for a country better framed than whole.
// Canada: the southern half, coast to coast and up to the Northwest Territories
// mines, because the empty Arctic would push every site into a thin strip.
// Some Atlantic on the right keeps Halifax clear of the zoom buttons on phones.
const FRAME: Partial<Record<Admin1Country, [number, number][]>> = {
    CA: [[-133, 54], [-123.5, 48.3], [-114, 62.8], [-95, 60], [-82.5, 41.7], [-65, 60.3], [-64, 43.4], [-46, 47]],
};

// Fitted to the outlines, with the height following the country's shape
// (clamped so a tall country still fits a screen).
export function countryView(code: Admin1Country, features: GeoFeature[]): MapView {
    const frame = FRAME[code];
    const fc = frame ? { type: "MultiPoint" as const, coordinates: frame } : collection(features);
    const probe = baseProjection(code).fitWidth(COUNTRY_WIDTH - 2 * PAD, fc);
    const [[, y0], [, y1]] = geoPath(probe).bounds(fc);
    const height = Math.round(Math.min(640, Math.max(420, y1 - y0 + 2 * PAD)));
    const projection = baseProjection(code).fitExtent(
        [[PAD, PAD], [COUNTRY_WIDTH - PAD, height - PAD]],
        fc,
    );
    return { projection, width: COUNTRY_WIDTH, height };
}
