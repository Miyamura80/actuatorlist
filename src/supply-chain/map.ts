import { SEGMENTS, type Segment } from "./companies/types";
import type { CountryCode } from "./countries";
import type { LinkKind } from "./link-kinds";
import type { Site } from "./sites";
import type { Confidence } from "./sourced";

// Map kit data: what the browser maps (frontend/src/components/maps/) and the
// server-rendered fallback (src/server/agent/supply-chain/map-svg.ts) both
// draw. Plain data, no d3, so the browser bundle and the server share it.

// TopoJSON assets under frontend/public/geo/ (see its README for sources).
export const GEO_DIR = "/geo";
export const WORLD_FILE = {
    "110m": "world-110m.json",
    "50m": "world-50m.json",
} as const;
export type WorldResolution = keyof typeof WORLD_FILE;

// Countries with an admin-1 (state / prefecture / province) outline file.
export const ADMIN1_COUNTRIES = [
    "JP",
    "CN",
    "KR",
    "US",
    "DE",
    "CH",
    "GB",
    "TW",
    "CA",
    "FR",
    "IT",
] as const;
export type Admin1Country = (typeof ADMIN1_COUNTRIES)[number];

export function admin1File(code: Admin1Country): string {
    return `${code.toLowerCase()}-admin1.json`;
}

// The world map is Pacific-centred: the atlas is about Japan, China, Korea and
// the US, and centring on 150E keeps all four on one side of the seam.
export const WORLD_VIEW = { width: 960, height: 500, centerLon: 150 } as const;

// Country pages a supply arc can link out to (live once the page ships).
export const COUNTRY_PAGE: Partial<Record<CountryCode, string>> = {
    JP: "/japan",
    CN: "/china",
    KR: "/korea",
    US: "/us",
    DE: "/germany",
    CH: "/switzerland",
    GB: "/uk",
    TW: "/taiwan",
    CA: "/canada",
    FR: "/france",
    IT: "/italy",
};

export interface LonLat {
    lon: number;
    lat: number;
}

// Segment identity on every map: a colour tile with the segment's object
// knocked out of it (SEGMENT_PICTO), the /policy "object tile" language, so
// colour is never the only channel. Validated as a categorical set on the
// dark surface (OKLCH L 0.665; CVD-separable with the pictograms as the
// secondary encoding).
export const SEGMENT_COLOR: Record<Segment, string> = {
    "ree-mining-refining": "#e36e13",
    "magnets-motors": "#a577eb",
    "gears-screws-bearings": "#af9100",
    "robot-actuator-oem": "#e06099",
};

// One pictogram per segment on a 24-unit grid, drawn into the tile's middle
// (TILE_MARK): `line` is stroked, `solid` is stroked and filled, `cut` is
// filled in the tile colour to punch holes back through a solid. Chosen by
// rendering candidates at 14 to 18 px: a pickaxe (mining), a tilted
// horseshoe magnet with solid poles (after Lucide's magnet, ISC, with its
// arms thinned to open the gap between the poles), a six-tooth gear, a solid
// robot face with its eyes and mouth cut out.
export interface Pictogram {
    line: string;
    solid?: string;
    cut?: string;
}
export const SEGMENT_PICTO: Record<Segment, Pictogram> = {
    "ree-mining-refining": {
        line: "M3.5 21 14 10.5",
        solid: "M7 4.5C13 2 20.5 6 20.5 17 17.5 10.5 13.5 7.5 7 4.5z",
    },
    "magnets-motors": {
        line: "M5.11 14.11 2 11l6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-3.11-3.11 6.75-6.77a3.38 3.38 0 0 0-4.78-4.78L5.11 14.11",
        solid: "M2 11 5.11 14.11 8.11 11.11 5 8zM13 22 9.89 18.89 12.89 15.89 16 19z",
    },
    "gears-screws-bearings": {
        line: "M9.07 4.77 9.53 1.49 14.47 1.49 14.93 4.77 16.79 5.85 19.87 4.61 22.34 8.88 19.73 10.93 19.73 13.07 22.34 15.12 19.87 19.39 16.79 18.15 14.93 19.23 14.47 22.51 9.53 22.51 9.07 19.23 7.21 18.15 4.13 19.39 1.66 15.12 4.27 13.07 4.27 10.93 1.66 8.88 4.13 4.61 7.21 5.85zM14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0",
    },
    "robot-actuator-oem": {
        line: "M12 2.5v3",
        solid: "M5 6.5h14a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2z",
        cut: "M10.4 12.5a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0zM17.4 12.5a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0zM9 16.4h6v1.3H9z",
    },
};

// Tile geometry both renderers share: a rounded square on the 24 grid, the
// pictogram scaled into its middle, strokes in grid units.
export const TILE_MARK = "translate(3.6 3.6) scale(0.7)";
export const TILE_STROKE = { tile: 1.6, mark: 2.6, dash: "2.4 2" } as const;

// What a group of pins holds, segment by segment in chain order (rare
// earths, magnets & motors, gears & bearings, robot makers).
export interface SegmentCount {
    segment: Segment;
    n: number;
}

export function segmentMix(pins: readonly { segment: Segment }[]): SegmentCount[] {
    return SEGMENTS.map((segment) => ({
        segment,
        n: pins.filter((p) => p.segment === segment).length,
    })).filter((c) => c.n > 0);
}

const SITE_NOUN: Record<Segment, string> = {
    "ree-mining-refining": "rare earth site",
    "magnets-motors": "magnet and motor site",
    "gears-screws-bearings": "gear and bearing site",
    "robot-actuator-oem": "robot maker site",
};

// "3 magnet and motor sites, 1 robot maker site": what a group holds, for
// its accessible name.
export function mixPhrase(mix: readonly SegmentCount[]): string {
    return mix
        .map(({ segment, n }) => `${n} ${SITE_NOUN[segment]}${n === 1 ? "" : "s"}`)
        .join(", ");
}

// Short names for the in-map key, where the full SEGMENT_LABEL wraps.
export const SEGMENT_SHORT: Record<Segment, string> = {
    "ree-mining-refining": "Rare earths",
    "magnets-motors": "Magnets & motors",
    "gears-screws-bearings": "Gears & bearings",
    "robot-actuator-oem": "Robots & actuators",
};

// A few cities per country map for orientation: the capital plus the
// largest metros. Plain geography, drawn faint under the site labels.
export interface RefCity extends LonLat {
    name: string;
    capital?: boolean;
}

export const REFERENCE_CITIES: Record<Admin1Country, readonly RefCity[]> = {
    JP: [
        { name: "Tokyo", lat: 35.6812, lon: 139.7671, capital: true },
        { name: "Osaka", lat: 34.6937, lon: 135.5023 },
        { name: "Nagoya", lat: 35.1815, lon: 136.9066 },
        { name: "Sapporo", lat: 43.0618, lon: 141.3545 },
        { name: "Fukuoka", lat: 33.5904, lon: 130.4017 },
    ],
    CN: [
        { name: "Beijing", lat: 39.9042, lon: 116.4074, capital: true },
        { name: "Shanghai", lat: 31.2304, lon: 121.4737 },
        { name: "Guangzhou", lat: 23.1291, lon: 113.2644 },
        { name: "Chengdu", lat: 30.5728, lon: 104.0668 },
        { name: "Wuhan", lat: 30.5928, lon: 114.3055 },
    ],
    KR: [
        { name: "Seoul", lat: 37.5665, lon: 126.978, capital: true },
        { name: "Busan", lat: 35.1796, lon: 129.0756 },
        { name: "Daegu", lat: 35.8714, lon: 128.6014 },
    ],
    US: [
        { name: "Washington", lat: 38.9072, lon: -77.0369, capital: true },
        { name: "New York", lat: 40.7128, lon: -74.006 },
        { name: "Los Angeles", lat: 34.0522, lon: -118.2437 },
        { name: "Chicago", lat: 41.8781, lon: -87.6298 },
        { name: "Houston", lat: 29.7604, lon: -95.3698 },
    ],
    DE: [
        { name: "Berlin", lat: 52.52, lon: 13.405, capital: true },
        { name: "Hamburg", lat: 53.5511, lon: 9.9937 },
        { name: "Munich", lat: 48.1351, lon: 11.582 },
        { name: "Cologne", lat: 50.9375, lon: 6.9603 },
        { name: "Stuttgart", lat: 48.7758, lon: 9.1829 },
    ],
    CH: [
        { name: "Bern", lat: 46.948, lon: 7.4474, capital: true },
        { name: "Zurich", lat: 47.3769, lon: 8.5417 },
        { name: "Geneva", lat: 46.2044, lon: 6.1432 },
        { name: "Basel", lat: 47.5596, lon: 7.5886 },
    ],
    GB: [
        { name: "London", lat: 51.5074, lon: -0.1278, capital: true },
        { name: "Birmingham", lat: 52.4862, lon: -1.8904 },
        { name: "Glasgow", lat: 55.8642, lon: -4.2518 },
        { name: "Belfast", lat: 54.5973, lon: -5.9301 },
    ],
    TW: [
        { name: "Taipei", lat: 25.033, lon: 121.5654, capital: true },
        { name: "Taichung", lat: 24.1477, lon: 120.6736 },
        { name: "Tainan", lat: 22.9999, lon: 120.227 },
        { name: "Kaohsiung", lat: 22.6273, lon: 120.3014 },
    ],
    CA: [
        { name: "Ottawa", lat: 45.4215, lon: -75.6972, capital: true },
        { name: "Calgary", lat: 51.0447, lon: -114.0719 },
        { name: "Winnipeg", lat: 49.8951, lon: -97.1384 },
    ],
    FR: [
        { name: "Paris", lat: 48.8566, lon: 2.3522, capital: true },
        { name: "Lyon", lat: 45.764, lon: 4.8357 },
        { name: "Marseille", lat: 43.2965, lon: 5.3698 },
        { name: "Toulouse", lat: 43.6047, lon: 1.4442 },
        { name: "Bordeaux", lat: 44.8378, lon: -0.5792 },
        { name: "Lille", lat: 50.6292, lon: 3.0573 },
    ],
    IT: [
        { name: "Rome", lat: 41.9028, lon: 12.4964, capital: true },
        { name: "Milan", lat: 45.4642, lon: 9.19 },
        { name: "Naples", lat: 40.8518, lon: 14.2681 },
        { name: "Turin", lat: 45.0703, lon: 7.6869 },
    ],
};

// One marker. Tile colour and pictogram encode the segment; `precision` other
// than "site" draws the tile hollow (dashed) because the pin is a city centre, not the
// gate. `company` is the short on-map label, `admin1` names a group of pins
// that share a region.
export interface MapPin extends LonLat {
    id: string;
    label: string;
    company?: string;
    admin1?: string;
    segment: Segment;
    precision: Site["precision"];
    country: CountryCode;
    companyId?: string;
    kind?: Site["kind"];
}

export interface MapArcEnd extends LonLat {
    id: string;
    label: string;
    // Where the end is drawn: the head office, or a plant when no head
    // office is on file.
    country: CountryCode;
    // The company's own country, the flag on chips and company cards alike.
    hqCountry: CountryCode;
    // The anchor site's admin-1 region ("Texas"), when recorded.
    admin1?: string;
}

// A great-circle supply arc, seller to buyer.
export interface MapArc {
    id: string;
    from: MapArcEnd;
    to: MapArcEnd;
    label: string;
    confidence: Confidence;
    kind: LinkKind;
}

// A named region to zoom to: [minLat, minLon, maxLat, maxLon], the same order
// as the country boxes in countries.ts.
export interface NamedCluster {
    id: string;
    label: string;
    bbox: [number, number, number, number];
}
