import { Suspense, lazy } from "react";
import { loadChunk } from "../../../lib/chunk-reload";
import { geoPath } from "d3-geo";
import { countryFlag } from "../../../../../src/country-flag";
import { collection, topoFeatures, useTopology } from "../../../components/maps/geo";
import { baseProjection } from "../../../components/maps/projection";
import type { Admin1Country } from "../../../../../src/supply-chain/map";
import {
    type HubCountry,
    type HubThumb,
    HUB_CNC,
    HUB_ELEMENTS,
    HUB_POLICY,
} from "../../../../../src/supply-chain/hub";

// Thumbnails for the /sc cards: a 3D render, or a small chart of the page's
// own data. All 16:9.

// Loaded on its own: it reads the teardowns, which stay out of the entry chunk.
const PartPrices = lazy(() => loadChunk(() => import("./PartPrices")));

const W = 320;
const H = 180;

export function StopThumb({ thumb }: { thumb: HubThumb }) {
    if ("chart" in thumb) return thumb.chart === "elements" ? <ElementTiles /> : thumb.chart === "idiot" ? <CostMountain /> : thumb.chart === "cnc" ? <OrderBars /> : <PolicyChart />;
    const render = <img className="hub-poster" src={`/sc-thumbs/${thumb.render}.webp`} alt={thumb.alt}
        loading="lazy" decoding="async" width={W} height={H} />;
    return thumb.priced ? <span className="hub-priced">{render}<Suspense fallback={null}><PartPrices /></Suspense></span> : render;
}

// The magnet metals as periodic-table tiles, all but the light ones filled.
function ElementTiles() {
    const size = 70;
    const gap = 10;
    const x0 = (W - (3 * size + 2 * gap)) / 2;
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={HUB_ELEMENTS.map((e) => e.name).join(", ")}>
        {HUB_ELEMENTS.map((e, i) => {
            const on = e.light ? "" : "-on";
            return <g key={e.symbol} transform={`translate(${x0 + (i % 3) * (size + gap)} ${15 + Math.floor(i / 3) * (size + gap)})`}>
                <rect width={size} height={size} className={`hub-tile hub-tile${on}`} />
                <text x={size / 2} y={size / 2 + 6} textAnchor="middle" className={`hub-tile-sym hub-tile-sym${on}`}>{e.symbol}</text>
                <text x={size / 2} y={size - 8} textAnchor="middle" className={`hub-tile-name hub-tile-name${on}`}>{e.name}</text>
            </g>;
        })}
    </svg>;
}

// A price standing upside down on the few tiles of metal under it.
function CostMountain() {
    const rows = 13;
    const step = 11;
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A mountain of cost standing on a few tiles of metal">
        {Array.from({ length: rows }, (_, row) => {
            const cols = 4 + row;
            return Array.from({ length: cols }, (_, col) => <rect key={`${row}-${col}`} width={step - 2} height={step - 2}
                x={W / 2 + (col - cols / 2) * step} y={H - 18 - (row + 1) * step} className={row === 0 ? "hub-cost-metal" : "hub-cost"} />);
        })}
    </svg>;
}

// Machine tool orders, one bar a year, the latest lit.
function OrderBars() {
    const step = 270 / HUB_CNC.length;
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Machine tool orders by year, highest in the latest">
        {HUB_CNC.map((v, i) => <rect key={i} x={25 + i * step} y={H - 20 - v * 135} width={step - 4} height={v * 135} className={i === HUB_CNC.length - 1 ? "hub-cost-metal" : "hub-cost"} />)}
    </svg>;
}

// Every measure as a dot by the year it started, one flagged lane per country.
function PolicyChart() {
    const years = HUB_POLICY.flatMap((j) => j.years);
    const y0 = Math.min(...years);
    const y1 = Math.max(...years);
    const x = (year: number) => 48 + ((year - y0) / Math.max(1, y1 - y0)) * 254;
    const lane = 154 / HUB_POLICY.length;
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`${years.length} policy measures from ${y0} to ${y1}`}>
        {HUB_POLICY.map((j, l) => {
            const y = 6 + (l + 0.5) * lane;
            // Dots sharing a year form a small grid, up to three rows high.
            const seen = new Map<number, number>();
            return <g key={j.code}>
                <text x="24" y={y + 5} textAnchor="middle" fontSize="14">{j.code === "INTL" ? "\u{1F310}" : countryFlag(j.code)}</text>
                <line x1="44" x2="308" y1={y} y2={y} className="hub-chart-rule" />
                {j.years.map((year, n) => {
                    const k = seen.get(year) ?? 0;
                    seen.set(year, k + 1);
                    const cols = Math.ceil(j.years.filter((o) => o === year).length / 3);
                    return <circle key={n} cx={x(year) + (Math.floor(k / 3) - (cols - 1) / 2) * 5} cy={y + [0, -5, 5][k % 3]!} r="2.2" className="hub-chart-dot" />;
                })}
            </g>;
        })}
        <text x="44" y={H - 7} className="hub-chart-label">{y0}</text>
        <text x="308" y={H - 7} textAnchor="end" className="hub-chart-label">{y1}</text>
    </svg>;
}

// The country's outline with every recorded site as a dot.
export function CountryThumb({ country }: { country: HubCountry }) {
    const topo = useTopology(country.geo);
    const features = topo ? topoFeatures(topo) : [];
    const projection = features.length
        ? baseProjection(country.code as Admin1Country).fitExtent([[10, 10], [W - 10, H - 10]], collection(features))
        : null;
    const path = projection ? geoPath(projection) : null;
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Map of ${country.name} with ${country.sites} sites`}>
        {path && features.map((f, n) => <path key={n} d={path(f) ?? undefined} className="hub-map-land" />)}
        {projection && country.points.map(([lon, lat], n) => {
            const p = projection([lon, lat]);
            return p ? <circle key={n} cx={p[0]} cy={p[1]} r="2.2" className="hub-chart-dot" /> : null;
        })}
    </svg>;
}
