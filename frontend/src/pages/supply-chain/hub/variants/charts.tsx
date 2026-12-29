import { geoNaturalEarth1, geoPath } from "d3-geo";
import { topoFeatures, useTopology } from "../../../../components/maps/geo";
import {
    ALT_FAMILIES,
    ALT_TRL,
    BOM_PRICES,
    CHAINS,
    DEALS_BY_YEAR,
    ELEMENTS,
    INVESTOR_LINKS,
    ND_STAGES,
    POLICY_BY_STATUS,
    POLICY_BY_TYPE,
    STARTUP_RAISES,
    STARTUP_SEGMENTS,
} from "./data";
import { INVESTOR_MIX } from "../../../../../../src/supply-chain/hub";

// The /sc thumbnail variations: small 16:9 SVG pictures in the site's black,
// grey and cyan, each drawn from one page's data.

export const W = 320;
export const H = 180;
export const SHADES = ["var(--cyan)", "var(--cyan-dim)", "#3f8f8c", "#285a58", "#1c3f3e"];

function Frame({ label, children }: { label: string; children: React.ReactNode }) {
    return <svg className="hub-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>{children}</svg>;
}

const usdShort = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${Math.round(v / 1e6)}M` : `$${Math.round(v)}`);

export function Poster({ name, alt }: { name: string; alt: string }) {
    return <img className="hub-poster" src={`/posters/${name}.png`} alt={alt} loading="lazy" decoding="async" width={W} height={H} />;
}

// Four small posters in a 2 by 2 grid.
export function Montage({ names }: { names: string[] }) {
    return <span className="hub-montage">{names.map((n) => <img key={n} src={`/posters/${n}.png`} alt="" loading="lazy" decoding="async" />)}</span>;
}

// Metals: the six elements as periodic-table tiles, heavy ones filled.
export function ElementTiles() {
    const size = 70;
    const gap = 10;
    const x0 = (W - (3 * size + 2 * gap)) / 2;
    return <Frame label={ELEMENTS.map((e) => e.name).join(", ")}>
        {ELEMENTS.map((e, i) => {
            const x = x0 + (i % 3) * (size + gap);
            const y = 12 + Math.floor(i / 3) * (size + gap);
            return <g key={e.symbol} transform={`translate(${x} ${y})`}>
                <rect width={size} height={size} className={e.heavy ? "hub-tile hub-tile-on" : "hub-tile"} />
                <text x={size / 2} y={size / 2 + 6} textAnchor="middle" className={e.heavy ? "hub-tile-sym hub-tile-sym-on" : "hub-tile-sym"}>{e.symbol}</text>
                <text x={size / 2} y={size - 8} textAnchor="middle" className={e.heavy ? "hub-tile-name hub-tile-name-on" : "hub-tile-name"}>{e.name}</text>
            </g>;
        })}
    </Frame>;
}

// Metals: the top country's share of neodymium at each stage.
export function StageBars() {
    const left = 92;
    const right = W - 44;
    return <Frame label={ND_STAGES.map((s) => `${s.stage} ${Math.round(s.share * 100)}% ${s.top}`).join(", ")}>
        <text x="16" y="22" className="hub-chart-label">Nd · top country share</text>
        {ND_STAGES.map((s, i) => {
            const y = 38 + i * 32;
            return <g key={s.stage}>
                <text x={left - 8} y={y + 12} textAnchor="end" className="hub-chart-label">{s.stage}</text>
                <rect x={left} y={y} width={right - left} height="16" className="hub-bar-track" />
                <rect x={left} y={y} width={(right - left) * s.share} height="16" fill={SHADES[Math.min(3, 3 - i)]} />
                <text x={right + 6} y={y + 12} className="hub-chart-value">{Math.round(s.share * 100)}%</text>
            </g>;
        })}
    </Frame>;
}

// Countries shaded by a value from 0 to 1, on the world outline.
export function WorldShade({ values, label, max }: { values: Record<string, number>; label: string; max?: number }) {
    const topo = useTopology("world-110m.json");
    const features = topo ? topoFeatures(topo) : [];
    const projection = geoNaturalEarth1().rotate([-150, 0]).fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
    const path = geoPath(projection);
    const top = max ?? Math.max(...Object.values(values), 1e-9);
    return <Frame label={label}>
        {features.map((f, n) => {
            const v = values[f.properties?.iso ?? ""] ?? 0;
            return <path key={n} d={path(f) ?? undefined} className="hub-map-land"
                style={v > 0 ? { fill: "var(--cyan)", fillOpacity: 0.25 + 0.75 * (v / top) } : undefined} />;
        })}
    </Frame>;
}

// Startups: money raised, largest first.
export function RaiseBars() {
    const max = STARTUP_RAISES[0]?.raised ?? 1;
    const bw = (W - 32) / STARTUP_RAISES.length;
    return <Frame label={`${STARTUP_RAISES.length} startups by money raised`}>
        {STARTUP_RAISES.map((s, i) => {
            const h = (s.raised / max) * 118;
            return <rect key={s.name} x={16 + i * bw + 2} y={140 - h} width={bw - 4} height={h} fill={i < 3 ? "var(--cyan)" : "#3f8f8c"} />;
        })}
        <line x1="16" x2={W - 16} y1="140.5" y2="140.5" className="hub-chart-rule" />
        <text x="16" y="160" className="hub-chart-label">{STARTUP_RAISES[0]?.name} {usdShort(max)}</text>
        <text x={W - 16} y="160" textAnchor="end" className="hub-chart-label">raised</text>
    </Frame>;
}

const SEGMENT_SHORT: Record<string, string> = {
    "Separation and refining": "Refine",
    "Metal and feedstock": "Metal",
    Magnets: "Magnet",
    Recycling: "Recycle",
    "Rare-earth-free magnets": "REE-free",
};

// Startups: one tile per company, grouped into its segment's column.
export function SegmentTiles() {
    const groups = STARTUP_SEGMENTS.filter((g) => g.names.length);
    const cw = (W - 24) / groups.length;
    return <Frame label={groups.map((g) => `${g.names.length} ${g.label}`).join(", ")}>
        {groups.map((g, gi) => <g key={g.label} transform={`translate(${12 + gi * cw} 0)`}>
            {g.names.map((name, i) => <rect key={name} x="6" y={124 - (i + 1) * 24} width={cw - 12} height="20" fill={SHADES[gi % SHADES.length]} />)}
            <text x={cw / 2} y="142" textAnchor="middle" className="hub-chart-value">{g.names.length}</text>
            <text x={cw / 2} y="158" textAnchor="middle" className="hub-chart-label">{SEGMENT_SHORT[g.label] ?? g.label.split(" ")[0]}</text>
        </g>)}
    </Frame>;
}

// Investors: who backed whom, investors on the left, startups on the right.
export function Network() {
    const { investors, startups, links } = INVESTOR_LINKS;
    const iy = (i: number) => 12 + (i / Math.max(1, investors.length - 1)) * (H - 24);
    const sy = (s: number) => 20 + (s / Math.max(1, startups.length - 1)) * (H - 40);
    const order = ["venture", "corporate", "state", "finance"];
    return <Frame label={`${links.length} deals between ${investors.length} investors and ${startups.length} startups`}>
        {links.map((l, n) => <path key={n} d={`M70 ${iy(l.i)} C160 ${iy(l.i)} 160 ${sy(l.s)} 250 ${sy(l.s)}`} className="hub-link" />)}
        {investors.map((inv, i) => <circle key={inv.name} cx="70" cy={iy(i)} r="2" fill={SHADES[order.indexOf(inv.type)]} />)}
        {startups.map((s, i) => <rect key={s} x="248" y={sy(i) - 4} width="8" height="8" fill="var(--cyan)" />)}
        <text x="62" y="14" textAnchor="end" className="hub-chart-label">{investors.length}</text>
        <text x="264" y="24" className="hub-chart-label">{startups.length}</text>
    </Frame>;
}

// Investors: deals per year.
export function DealsBars() {
    const max = Math.max(...DEALS_BY_YEAR.map((d) => d.deals), 1);
    const bw = (W - 48) / DEALS_BY_YEAR.length;
    return <Frame label={DEALS_BY_YEAR.map((d) => `${d.year}: ${d.deals} deals`).join(", ")}>
        {DEALS_BY_YEAR.map((d, i) => {
            const h = (d.deals / max) * 110;
            const x = 24 + i * bw;
            return <g key={d.year}>
                <rect x={x + 8} y={140 - h} width={bw - 16} height={h} fill={i === DEALS_BY_YEAR.length - 1 ? "var(--cyan)" : "#3f8f8c"} />
                <text x={x + bw / 2} y={134 - h} textAnchor="middle" className="hub-chart-value">{d.deals}</text>
                <text x={x + bw / 2} y="158" textAnchor="middle" className="hub-chart-label">{d.year}</text>
            </g>;
        })}
        <line x1="24" x2={W - 24} y1="140.5" y2="140.5" className="hub-chart-rule" />
    </Frame>;
}

// Investors: a ring split by kind of money, the total in the middle.
export function Donut() {
    const kinds = [...INVESTOR_MIX].sort((a, b) => b.count - a.count);
    const total = kinds.reduce((t, k) => t + k.count, 0);
    const r = 58;
    const c = 2 * Math.PI * r;
    let at = 0;
    return <Frame label={kinds.map((k) => `${k.count} ${k.label}`).join(", ")}>
        <g transform={`translate(96 90) rotate(-90)`}>
            {kinds.map((k, i) => {
                const len = (k.count / total) * c;
                const el = <circle key={k.type} r={r} fill="none" stroke={SHADES[i]} strokeWidth="18"
                    strokeDasharray={`${len - 2} ${c - len + 2}`} strokeDashoffset={-at} />;
                at += len;
                return el;
            })}
        </g>
        <text x="96" y="98" textAnchor="middle" className="hub-big">{total}</text>
        {kinds.map((k, i) => <g key={k.type} transform={`translate(184 ${52 + i * 22})`}>
            <rect width="9" height="9" y="1" fill={SHADES[i]} />
            <text x="15" y="9" className="hub-chart-label">{k.count} {k.type}</text>
        </g>)}
    </Frame>;
}

// Manufacturing: each process chain as a row of step nodes.
export function ChainDots() {
    return <Frame label={CHAINS.map((c) => `${c.label}: ${c.steps} steps`).join(", ")}>
        {CHAINS.map((ch, r) => {
            const y = 62 + r * 58;
            const step = (W - 40) / Math.max(1, ch.steps - 1);
            return <g key={ch.label}>
                <text x="20" y={y - 16} className="hub-chart-label">{ch.label} · {ch.steps} steps</text>
                <line x1="20" x2={W - 20} y1={y} y2={y} className="hub-chart-rule" />
                {Array.from({ length: ch.steps }, (_, k) => <rect key={k} x={20 + k * step - 3} y={y - 3} width="6" height="6"
                    transform={`rotate(45 ${20 + k * step} ${y})`} fill={k === ch.steps - 1 ? "var(--cyan)" : "#000"} stroke="var(--cyan-dim)" />)}
            </g>;
        })}
    </Frame>;
}

// Bill of materials: each teardown's price, with the analyst range.
export function PriceBars() {
    const max = Math.max(...BOM_PRICES.map((b) => b.range?.[1] ?? b.price));
    const left = 128;
    const right = W - 52;
    const x = (v: number) => left + (v / max) * (right - left);
    return <Frame label={BOM_PRICES.map((b) => `${b.name} $${b.price}`).join(", ")}>
        {BOM_PRICES.map((b, i) => {
            const y = 40 + i * 42;
            return <g key={b.name}>
                <text x={left - 8} y={y + 12} textAnchor="end" className="hub-chart-label">{b.name}</text>
                <rect x={left} y={y} width={x(b.price) - left} height="16" fill={SHADES[i]} />
                {b.range && <line x1={x(b.range[0])} x2={x(b.range[1])} y1={y + 8} y2={y + 8} className="hub-range" />}
                <text x={x(b.range?.[1] ?? b.price) + 6} y={y + 12} className="hub-chart-value">${b.price.toLocaleString("en-US")}</text>
            </g>;
        })}
    </Frame>;
}

// Alternatives: each technology on a 1 to 9 readiness scale, one row per family.
export function TrlDots() {
    const left = 82;
    const right = W - 16;
    const x = (t: number) => left + ((t - 1) / 8) * (right - left);
    const seen = new Map<string, number>();
    return <Frame label={`${ALT_TRL.length} technologies by readiness level`}>
        {ALT_FAMILIES.map((f, r) => <g key={f}>
            <line x1={left} x2={right} y1={30 + r * 32} y2={30 + r * 32} className="hub-chart-rule" />
            <text x={left - 8} y={33 + r * 32} textAnchor="end" className="hub-chart-label">{f.replace("ree-free-", "").replace("artificial-", "")}</text>
        </g>)}
        {ALT_TRL.map((t) => {
            const key = `${t.family}:${t.trl}`;
            const k = seen.get(key) ?? 0;
            seen.set(key, k + 1);
            return <circle key={t.name} cx={x(t.trl) - k * 7} cy={30 + t.family * 32} r="3.5" className="hub-chart-dot" />;
        })}
        <text x={left} y={H - 12} className="hub-chart-label">TRL 1</text>
        <text x={right} y={H - 12} textAnchor="end" className="hub-chart-label">TRL 9</text>
    </Frame>;
}

// Policy: measures by type, as horizontal bars.
export function TypeBars() {
    const max = Math.max(...POLICY_BY_TYPE.map((t) => t.count));
    const left = 130;
    const right = W - 40;
    return <Frame label={POLICY_BY_TYPE.map((t) => `${t.count} ${t.label}`).join(", ")}>
        {POLICY_BY_TYPE.map((t, i) => {
            const y = 32 + i * 32;
            return <g key={t.label}>
                <text x={left - 8} y={y + 12} textAnchor="end" className="hub-chart-label">{t.label}</text>
                <rect x={left} y={y} width={((right - left) * t.count) / max} height="16" fill={SHADES[i]} />
                <text x={left + ((right - left) * t.count) / max + 6} y={y + 12} className="hub-chart-value">{t.count}</text>
            </g>;
        })}
    </Frame>;
}

// Policy: one stacked bar of status, big number for measures in force.
export function StatusBar() {
    const total = POLICY_BY_STATUS.reduce((t, s) => t + s.count, 0);
    const inForce = POLICY_BY_STATUS.find((s) => s.label === "In force")?.count ?? 0;
    const order = [...POLICY_BY_STATUS].sort((a, b) => b.count - a.count);
    let x = 20;
    return <Frame label={POLICY_BY_STATUS.map((s) => `${s.count} ${s.label}`).join(", ")}>
        <text x="20" y="62" className="hub-big">{inForce}</text>
        <text x="20" y="80" className="hub-chart-label">of {total} measures in force</text>
        {order.map((s, i) => {
            const w = ((W - 40) * s.count) / total;
            const el = <rect key={s.label} x={x} y="96" width={Math.max(0, w - 2)} height="22" fill={SHADES[i]} />;
            x += w;
            return el;
        })}
        {order.slice(0, 4).map((s, i) => <g key={s.label} transform={`translate(${20 + (i % 2) * 140} ${134 + Math.floor(i / 2) * 18})`}>
            <rect width="8" height="8" y="1" fill={SHADES[i]} />
            <text x="12" y="9" className="hub-chart-label">{s.count} {s.label.toLowerCase()}</text>
        </g>)}
    </Frame>;
}
