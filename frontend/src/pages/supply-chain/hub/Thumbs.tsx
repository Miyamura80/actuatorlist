import { geoPath } from "d3-geo";
import { collection, topoFeatures, useTopology } from "../../../components/maps/geo";
import { baseProjection } from "../../../components/maps/projection";
import type { Admin1Country } from "../../../../../src/supply-chain/map";
import {
    type HubCountry,
    type HubThumb,
    HUB_ELEMENTS,
    INVESTOR_MIX,
    POLICY_DOTS,
    POLICY_LANE_NAMES,
} from "../../../../../src/supply-chain/hub";

// Thumbnails for the /sc cards: a 3D poster where the page has a scene, a
// small chart of the page's own data where it does not. All 16:9.

const W = 320;
const H = 180;

export function StopThumb({ thumb }: { thumb: HubThumb }) {
    if ("poster" in thumb) {
        return <img className="hub-poster" src={`/posters/${thumb.poster}.png`} alt={thumb.alt}
            loading="lazy" decoding="async" width={W} height={H} />;
    }
    if (thumb.chart === "elements") return <ElementTiles />;
    return thumb.chart === "investors" ? <InvestorsChart /> : <PolicyChart />;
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

// One square per investor, grouped by kind, brightest for the largest kind.
const SHADES = ["var(--cyan)", "var(--cyan-dim)", "#3f8f8c", "#285a58"];

function InvestorsChart() {
    const kinds = [...INVESTOR_MIX].sort((a, b) => b.count - a.count);
    const cell = 14;
    const gap = 4;
    const cols = 11;
    const x0 = (W - (cols * cell + (cols - 1) * gap)) / 2;
    let i = 0;
    const squares = kinds.flatMap((k, ki) => Array.from({ length: k.count }, () => {
        const n = i++;
        return { x: x0 + (n % cols) * (cell + gap), y: 18 + Math.floor(n / cols) * (cell + gap), fill: SHADES[ki]! };
    }));
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={kinds.map((k) => `${k.count} ${k.label.toLowerCase()}`).join(", ")}>
        {squares.map((s, n) => <rect key={n} x={s.x} y={s.y} width={cell} height={cell} fill={s.fill} />)}
        {kinds.map((k, ki) => <g key={k.type} transform={`translate(${x0 + (ki % 2) * 110} ${118 + Math.floor(ki / 2) * 18})`}>
            <rect width="8" height="8" y="1" fill={SHADES[ki]} />
            <text x="14" y="9" className="hub-chart-label">{k.count} {k.type}</text>
        </g>)}
    </svg>;
}

// Every measure as a dot on its lane, by the year it started.
function PolicyChart() {
    const years = POLICY_DOTS.map((d) => d.year);
    const y0 = Math.min(...years);
    const y1 = Math.max(...years);
    const left = 46;
    const right = W - 18;
    const top = 18;
    const lane = (H - top - 26) / POLICY_LANE_NAMES.length;
    const x = (year: number) => left + ((year - y0) / Math.max(1, y1 - y0)) * (right - left);
    // Dots sharing a lane and year form a small grid, up to three rows
    // high, centred on the year, so a busy year stays inside its lane.
    const total = new Map<string, number>();
    for (const d of POLICY_DOTS) total.set(`${d.lane}:${d.year}`, (total.get(`${d.lane}:${d.year}`) ?? 0) + 1);
    const seen = new Map<string, number>();
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`${POLICY_DOTS.length} policy measures from ${y0} to ${y1}`}>
        {POLICY_LANE_NAMES.map(({ short: name }, l) => <g key={name}>
            <line x1={left} x2={right} y1={top + (l + 0.5) * lane} y2={top + (l + 0.5) * lane} className="hub-chart-rule" />
            <text x={left - 8} y={top + (l + 0.5) * lane + 3} textAnchor="end" className="hub-chart-label">{name}</text>
        </g>)}
        {POLICY_DOTS.map((d, n) => {
            const key = `${d.lane}:${d.year}`;
            const k = seen.get(key) ?? 0;
            seen.set(key, k + 1);
            const cols = Math.ceil((total.get(key) ?? 1) / 3);
            const dx = (Math.floor(k / 3) - (cols - 1) / 2) * 4.5;
            const dy = [0, -4.5, 4.5][k % 3]!;
            return <circle key={n} cx={x(d.year) + dx} cy={top + (d.lane + 0.5) * lane + dy} r="2" className="hub-chart-dot" />;
        })}
        <text x={left} y={H - 8} className="hub-chart-label">{y0}</text>
        <text x={right} y={H - 8} textAnchor="end" className="hub-chart-label">{y1}</text>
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
