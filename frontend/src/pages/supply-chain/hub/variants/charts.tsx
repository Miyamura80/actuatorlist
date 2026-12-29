import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { ReactNode } from "react";
import { countryFlag } from "../../../../../../src/country-flag";
import { topoFeatures, useTopology } from "../../../../components/maps/geo";
import { EU_MEMBERS, JURISDICTIONS, TYPE_LABELS, teardownPrices } from "./data";

// The /sc thumbnail options: renders from frontend/scripts/hub-thumbs with
// live prices on top, and the policy charts with country flags. All 16:9.

const W = 320;
const H = 180;
const SHADES = ["var(--cyan)", "#58b5b1", "#33706e", "#1d4543"];

function Frame({ label, children }: { label: string; children: ReactNode }) {
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>{children}</svg>;
}

export function Render({ name, alt }: { name: string; alt: string }) {
    return <img className="hub-poster" src={`/sc-thumbs/${name}.webp`} alt={alt} loading="lazy" decoding="async" width={W} height={H} />;
}

// A render with prices set over it, in the picture's own 320 by 180 units.
function Priced({ name, alt, children }: { name: string; alt: string; children: ReactNode }) {
    return <span className="hub-priced">
        <Render name={name} alt={alt} />
        <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">{children}</svg>
    </span>;
}

const usd = (v: number | undefined) => `$${(v ?? 0).toLocaleString("en-US")}`;
const OPTIMUS = teardownPrices("optimus-linear");
const COBOT = teardownPrices("harmonic-frameless");

function PriceTag({ x, y, value, anchor = "middle" }: { x: number; y: number; value: number | undefined; anchor?: "start" | "middle" }) {
    return <text x={x} y={y} textAnchor={anchor} className="hub-price">{usd(value)}</text>;
}

export function PricedStacks() {
    return <Priced name="bom-pedestals" alt="Optimus actuator parts standing on coin stacks sized to their cost">
        {["roller-screw", "force-sensor", "other-parts", "frameless-motor"].map((id, i) =>
            <PriceTag key={id} x={[55, 125, 194, 267][i]!} y={171} value={OPTIMUS.groups[id]} />)}
    </Priced>;
}

export function PricedExplode() {
    const groups: [string, number, number][] = [["other-parts", 20, 52], ["frameless-motor", 62, 149], ["roller-screw", 156, 252], ["force-sensor", 280, 304]];
    return <Priced name="bom-exploded" alt="Exploded Optimus linear actuator with the price of each part group">
        {groups.map(([id, a, b]) => <g key={id}>
            <path d={`M${a} 57 V52 H${b} V57`} className="hub-bracket" />
            <PriceTag x={(a + b) / 2} y={45} value={OPTIMUS.groups[id]} />
        </g>)}
        <text x="20" y="162" className="hub-price-total">{usd(OPTIMUS.total)}</text>
        <text x="82" y="162" className="hub-chart-label">per actuator</text>
    </Priced>;
}

export function PricedLayout() {
    return <Priced name="bom-layout" alt="Strain-wave cobot joint parts laid out in three priced groups">
        {["strain-wave-gear", "frameless-motor", "other-parts"].map((id, i) =>
            <PriceTag key={id} x={[60, 160, 258][i]!} y={18} value={COBOT.groups[id]} />)}
    </Priced>;
}

export function PricedGrid() {
    return <Priced name="bom-column" alt="Four Optimus actuator part groups, each with its price">
        <path d="M160 0 V180 M0 90 H320" className="hub-chart-rule" />
        {["roller-screw", "force-sensor", "other-parts", "frameless-motor"].map((id, i) =>
            <PriceTag key={id} x={10 + (i % 2) * 160} y={82 + Math.floor(i / 2) * 90} value={OPTIMUS.groups[id]} anchor="start" />)}
    </Priced>;
}

// A flag centred on a point; multilateral deals get a globe.
function FlagMark({ code, x, y, size }: { code: string; x: number; y: number; size: number }) {
    return <text x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size}>{code === "INTL" ? "🌐" : countryFlag(code)}</text>;
}

const label = JURISDICTIONS.map((j) => `${j.code} ${j.count}`).join(", ");

// Every measure as a dot by start year, one flagged lane per country.
export function FlagTimeline() {
    const years = JURISDICTIONS.flatMap((j) => j.years);
    const y0 = Math.min(...years);
    const y1 = Math.max(...years);
    const x = (y: number) => 48 + ((y - y0) / Math.max(1, y1 - y0)) * 254;
    const lane = 154 / JURISDICTIONS.length;
    return <Frame label={`Policy measures by start year: ${label}`}>
        {JURISDICTIONS.map((j, l) => {
            const y = 6 + (l + 0.5) * lane;
            const seen = new Map<number, number>();
            return <g key={j.code}>
                <FlagMark code={j.code} x={24} y={y} size={14} />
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
    </Frame>;
}

// Where each flag sits on the map, as [lon, lat].
const PIN: Record<string, [number, number]> = {
    CN: [92, 40], US: [-98, 40], EU: [12, 50], JP: [158, 42], KR: [142, 20], AU: [134, -25], IN: [72, 12],
};

export function FlagMap() {
    const topo = useTopology("world-110m.json");
    const features = topo ? topoFeatures(topo) : [];
    const projection = geoNaturalEarth1().rotate([-150, 0]).fitExtent([[4, 4], [W - 4, H - 4]], { type: "Sphere" });
    const path = geoPath(projection);
    const counts = new Map(JURISDICTIONS.map((j) => [j.code, j.count]));
    const top = Math.max(...counts.values());
    return <Frame label={`Policy measures by country: ${label}`}>
        {features.map((f, n) => {
            const iso = f.properties?.iso ?? "";
            const v = counts.get(EU_MEMBERS.includes(iso) ? "EU" : iso) ?? 0;
            return <path key={n} d={path(f) ?? undefined} className="hub-map-land"
                style={v ? { fill: "var(--cyan)", fillOpacity: 0.15 + 0.5 * (v / top) } : undefined} />;
        })}
        {JURISDICTIONS.map((j) => {
            const p = PIN[j.code] && projection(PIN[j.code]!);
            return p ? <g key={j.code} transform={`translate(${p[0]} ${p[1]})`}>
                <rect x="-17" y="-8" width="34" height="16" rx="8" className="hub-pin" />
                <FlagMark code={j.code} x={-7} y={0} size={11} />
                <text x="8" y="3.4" textAnchor="middle" className="hub-chart-value">{j.count}</text>
            </g> : null;
        })}
    </Frame>;
}

// Measures per country as stacked bars, split by type.
export function FlagBars() {
    const top = Math.max(...JURISDICTIONS.map((j) => j.count));
    const row = 142 / JURISDICTIONS.length;
    return <Frame label={`Policy measures by country and type: ${label}`}>
        {JURISDICTIONS.map((j, r) => {
            const y = 8 + r * row;
            let x = 42;
            return <g key={j.code}>
                <FlagMark code={j.code} x={22} y={y + row / 2} size={14} />
                {j.types.map((n, t) => {
                    const w = (n / top) * 236;
                    const el = n ? <rect key={t} x={x} y={y + 3} width={Math.max(1, w - 1)} height={row - 6} fill={SHADES[t]} /> : null;
                    x += w;
                    return el;
                })}
                <text x={x + 5} y={y + row / 2 + 3.5} className="hub-chart-value">{j.count}</text>
            </g>;
        })}
        {TYPE_LABELS.map((t, i) => <g key={t} transform={`translate(${14 + [0, 84, 142, 206][i]!} 162)`}>
            <rect width="8" height="8" fill={SHADES[i]} />
            <text x="12" y="7.5" className="hub-chart-label">{t.split(" ")[0]}</text>
        </g>)}
    </Frame>;
}

// A wall of flags, one per measure; those not in force are dimmed.
export function FlagWall() {
    const flags = JURISDICTIONS.flatMap((j) => Array.from({ length: j.count }, (_, k) => ({ code: j.code, on: k < j.inForce })));
    const cols = 13;
    const rows = Math.ceil(flags.length / cols);
    return <Frame label={`One flag per policy measure: ${label}`}>
        {flags.map((f, i) => <g key={i} opacity={f.on ? 1 : 0.28}>
            <FlagMark code={f.code} x={22 + (i % cols) * 23} y={90 + (Math.floor(i / cols) - (rows - 1) / 2) * 25} size={17} />
        </g>)}
    </Frame>;
}
