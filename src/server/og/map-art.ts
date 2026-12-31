import { readFileSync } from "node:fs";
import { GEO_DIR, WORLD_FILE } from "@/supply-chain/map";
import {
    type GeoPermissibleObjects,
    type GeoProjection,
    geoAlbersUsa,
    geoConicEqualArea,
    geoMercator,
    geoPath,
} from "d3-geo";
import { feature } from "topojson-client";
import { INK, publicFile } from "./draw";

// A map for the right of a card: land outlines with one dot per site.

type Shape = { properties: { iso?: string } | null };
type Point = readonly [lon: number, lat: number];

const files = new Map<string, Shape[]>();
function shapes(file: string): Shape[] {
    let list = files.get(file);
    if (!list) {
        const topo = JSON.parse(readFileSync(publicFile(`${GEO_DIR}/${file}`), "utf8"));
        const key = Object.keys(topo.objects)[0] ?? "";
        const parsed = feature(topo, topo.objects[key]) as unknown as {
            features: Shape[];
        };
        list = parsed.features;
        files.set(file, list);
    }
    return list;
}

const FRAME: [Point, Point] = [
    [650, 120],
    [1150, 560],
];

function draw(
    proj: GeoProjection,
    land: Shape[],
    lit: (s: Shape) => boolean,
    at: readonly Point[],
) {
    const path = geoPath(proj).digits(1);
    const outlines = land
        .map((s) => {
            const d = path(s as unknown as GeoPermissibleObjects);
            return d
                ? `<path d="${d}" fill="${lit(s) ? "#1e3a39" : "#101212"}" stroke="${lit(s) ? "#4a8e8b" : "#262b2c"}" stroke-width=".8"/>`
                : "";
        })
        .join("");
    const dots = at
        .map((p) => {
            const xy = proj([p[0], p[1]]);
            return xy
                ? `<circle cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="5" fill="${INK.cyan}" stroke="#000" stroke-width="1.5"/>`
                : "";
        })
        .join("");
    return outlines + dots;
}

function countryProjection(code: string): GeoProjection {
    if (code === "US") return geoAlbersUsa();
    // Mercator stretches the Canadian Arctic; same conic as the page's map.
    if (code === "CA") return geoConicEqualArea().parallels([45, 60]).rotate([95, 0]);
    return geoMercator();
}

// One country from its state or province outlines.
export function countryMap(
    code: string,
    file: string,
    points: readonly Point[],
): string {
    const land = shapes(file);
    const all = { type: "FeatureCollection", features: land } as unknown;
    const proj = countryProjection(code).fitExtent(
        FRAME as [[number, number], [number, number]],
        all as Parameters<GeoProjection["fitExtent"]>[1],
    );
    return draw(proj, land, () => true, points);
}

// A region of the world map, its member countries lit, faded at the left so
// neighbouring land never runs under the title.
export function regionMap(
    box: { type: "MultiPoint"; coordinates: [number, number][] },
    members: readonly string[],
    points: readonly Point[],
): string {
    const proj = geoMercator()
        .fitExtent(FRAME as [[number, number], [number, number]], box)
        .clipExtent([
            [600, 100],
            [1200, 600],
        ]);
    const body = draw(
        proj,
        shapes(WORLD_FILE["110m"]),
        (s) => members.includes(s.properties?.iso ?? ""),
        points,
    );
    return `<defs><linearGradient id="f"><stop stop-color="#000"/><stop offset=".15" stop-color="#fff"/></linearGradient><mask id="k"><rect x="600" y="100" width="600" height="500" fill="url(#f)"/></mask></defs><g mask="url(#k)">${body}</g>`;
}
