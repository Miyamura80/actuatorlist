import { type ReactNode, useState } from "react";
import {
    dealStartup,
    INVESTOR_TYPE_LABEL,
    INVESTOR_TYPES,
    METAL_INVESTOR_YEARS,
    METAL_INVESTORS,
    type MetalDeal,
    type MetalInvestor,
} from "../../../../../src/supply-chain/metals/investors";
import { METAL_STARTUP_SEGMENTS, type MetalStartupSegment } from "../../../../../src/supply-chain/metals/startups";
import { getSource } from "../../../../../src/supply-chain/sources";
import { CompanyLogo } from "../../../components/CompanyLogo";

// One track per investor, grouped by the kind of money, with a dot per round
// coloured by the startup's stage: filled where the investor led, a ring
// where it joined. The /investors ledger's drafting rules (inv-* styles).

const [Y0, Y1] = METAL_INVESTOR_YEARS;
const NOW = 2026.9; // November 2026
const L = 250;
const R = 80;
const W = 1040;
const RH = 26;
const HEAD = 34;
const TOP = 34;
const CHIP_H = 30;
const CHIPS_PER_LINE = 2;
const expandH = (n: number) => Math.ceil(Math.max(n, 1) / CHIPS_PER_LINE) * CHIP_H + 12;
const sx = (yr: number) => L + ((yr - Y0) / (Y1 - Y0)) * (W - L - R);

export const SEGMENT_COLOR: Record<MetalStartupSegment, string> = {
    separation: "#ffc48a",
    metal: "#ffe08a",
    magnet: "#8fb4ff",
    recycling: "#b9f2a1",
    "ree-free": "#d4b8ff",
};

const segOf = (d: MetalDeal) => dealStartup(d).segment;

function SourceLink({ ids }: { ids: readonly string[] }) {
    const src = ids.map(getSource).find(Boolean);
    return src ? (
        <a href={src.url} target="_blank" rel="noopener">
            {src.publisher}
        </a>
    ) : null;
}

function Chips({ inv, deals }: { inv: MetalInvestor; deals: MetalDeal[] }) {
    return (
        <ul className="inv-chips" aria-label={`${inv.name} rounds`}>
            {deals.map((d) => {
                const s = dealStartup(d);
                return (
                    <li key={`${d.startup}${d.round}`} className="inv-chip">
                        <i className="inv-tip-kind" style={{ background: SEGMENT_COLOR[s.segment] }} title={METAL_STARTUP_SEGMENTS[s.segment].label} />
                        <b>{s.name}</b>
                        <span className="inv-chip-m">
                            {d.round} {d.year}
                        </span>
                        {d.lead && <span className="inv-lead">LEAD</span>}
                        <SourceLink ids={d.sources} />
                    </li>
                );
            })}
        </ul>
    );
}

interface Tip {
    body: ReactNode;
    x: number;
    y: number;
}

function DealTip({ inv, d }: { inv: MetalInvestor; d: MetalDeal }) {
    const s = dealStartup(d);
    return (
        <>
            <b>{s.name}</b>
            <span className="inv-tip-m">{s.note}</span>
            <div className="inv-tip-row">
                <i className="inv-tip-kind" style={{ background: SEGMENT_COLOR[s.segment] }} />
                {METAL_STARTUP_SEGMENTS[s.segment].label}
            </div>
            <div className="inv-tip-row">
                {d.round}, {d.year}
            </div>
            <div className="inv-tip-row">
                {inv.name} <span className="inv-tip-m">{d.lead ? "led the round" : "joined the round"}</span>
            </div>
        </>
    );
}

export function InvestorLedger({ active }: { active: readonly MetalStartupSegment[] }) {
    const [tip, setTip] = useState<Tip | null>(null);
    const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
    const toggle = (name: string) =>
        setOpen((cur) => {
            const next = new Set(cur);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });
    const shown = (i: MetalInvestor) => i.deals.filter((d) => active.includes(segOf(d)));
    const groups = INVESTOR_TYPES.map((t) => ({
        type: t,
        rows: METAL_INVESTORS.filter((i) => i.type === t && shown(i).length > 0).sort(
            (a, b) => Math.min(...shown(a).map((d) => d.year)) - Math.min(...shown(b).map((d) => d.year)) || a.name.localeCompare(b.name),
        ),
    })).filter((g) => g.rows.length > 0);
    const rowH = (i: MetalInvestor) => RH + (open.has(i.name) ? expandH(shown(i).length) : 0);
    const H = TOP + groups.reduce((t, g) => t + HEAD + g.rows.reduce((u, i) => u + rowH(i), 0), 0) + 24;
    const years = Array.from({ length: Y1 - Y0 }, (_, i) => Y0 + i);
    const hover = (body: ReactNode) => ({
        onPointerEnter: (e: React.PointerEvent) => setTip({ body, x: e.clientX, y: e.clientY }),
        onPointerMove: (e: React.PointerEvent) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t)),
        onPointerLeave: () => setTip(null),
        onFocus: (e: React.FocusEvent<SVGGElement>) => {
            const r = e.currentTarget.getBoundingClientRect();
            setTip({ body, x: r.right, y: r.top });
        },
        onBlur: () => setTip(null),
    });
    let y = TOP;

    return (
        <>
            <div className="inv-scroll">
                <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Each investor's magnet metal rounds by year, grouped by kind of investor">
                    {Array.from({ length: Y1 - Y0 + 1 }, (_, i) => (
                        <line key={i} x1={sx(Y0 + i)} x2={sx(Y0 + i)} y1={TOP - 6} y2={H - 22} stroke="var(--line)" />
                    ))}
                    {years.map((yr) => (
                        <g key={yr} className="inv-mono">
                            <text x={sx(yr + 0.5)} y={TOP - 14} textAnchor="middle" fill="var(--muted)" fontSize={11}>
                                {yr}
                            </text>
                            <text x={sx(yr + 0.5)} y={H - 6} textAnchor="middle" fill="var(--inv-faint)" fontSize={11}>
                                {yr}
                            </text>
                        </g>
                    ))}
                    <text x={W - R + 14} y={TOP - 14} className="inv-mono" fill="var(--muted)" fontSize={11}>
                        ROUNDS
                    </text>
                    {groups.map((g) => {
                        const headY = y;
                        y += HEAD;
                        return (
                            <g key={g.type}>
                                <text x={14} y={headY + 22} className="inv-mono inv-group" fill="var(--muted)">
                                    {INVESTOR_TYPE_LABEL[g.type].toUpperCase()} · {g.rows.length}
                                </text>
                                {g.rows.map((inv) => {
                                    const top = y;
                                    y += rowH(inv);
                                    const cy = top + RH / 2;
                                    const deals = shown(inv);
                                    const isOpen = open.has(inv.name);
                                    const seen: Record<number, number> = {};
                                    return (
                                        <g key={inv.name}>
                                            <g
                                                className="inv-fold inv-hit"
                                                tabIndex={0}
                                                role="button"
                                                aria-expanded={isOpen}
                                                aria-label={`${inv.name}: ${isOpen ? "hide" : "show"} rounds`}
                                                onClick={() => toggle(inv.name)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        toggle(inv.name);
                                                    }
                                                }}
                                            >
                                                <rect x={0} y={cy - RH / 2} width={L - 4} height={RH} fill="transparent" />
                                                <path
                                                    d={isOpen ? `M2,${cy - 3} l4,4 l4,-4` : `M3,${cy - 5} l4,4 l-4,4`}
                                                    fill="none"
                                                    stroke="var(--muted)"
                                                    strokeWidth={1.4}
                                                />
                                                <foreignObject x={14} y={cy - 8} width={16} height={16}>
                                                    <CompanyLogo name={inv.name} size={16} />
                                                </foreignObject>
                                                <text x={36} y={cy + 5} fill="var(--text)" fontSize={13} fontWeight={inv.topFund ? 700 : 400}>
                                                    {inv.name}
                                                </text>
                                            </g>
                                            <line x1={sx(Y0)} x2={sx(NOW)} y1={cy} y2={cy} stroke="var(--line-strong)" />
                                            {deals.map((d) => {
                                                const n = seen[d.year] ?? 0;
                                                seen[d.year] = n + 1;
                                                const cx = sx(d.year + 0.5) + n * 16 - 8;
                                                const color = SEGMENT_COLOR[segOf(d)];
                                                return (
                                                    <g
                                                        key={`${d.startup}${d.round}`}
                                                        className="inv-hit inv-dot"
                                                        tabIndex={0}
                                                        aria-label={`${inv.name}, ${dealStartup(d).name}, ${d.round}, ${d.year}`}
                                                        {...hover(<DealTip inv={inv} d={d} />)}
                                                    >
                                                        <circle cx={cx} cy={cy} r={12} fill="transparent" />
                                                        <circle className="inv-mark" cx={cx} cy={cy} r={5.5} fill={d.lead ? color : "var(--panel)"} stroke={color} strokeWidth={2} />
                                                    </g>
                                                );
                                            })}
                                            <text x={W - R + 14} y={cy + 5} className="inv-mono" fill="var(--muted)" fontSize={13}>
                                                {deals.length}
                                            </text>
                                            {isOpen && (
                                                <foreignObject x={14} y={top + RH} width={W - 28} height={expandH(deals.length)}>
                                                    <Chips inv={inv} deals={deals} />
                                                </foreignObject>
                                            )}
                                        </g>
                                    );
                                })}
                            </g>
                        );
                    })}
                </svg>
            </div>
            {tip && (
                <div
                    className="inv-tip"
                    style={{
                        left: Math.max(8, tip.x + 314 > window.innerWidth ? tip.x - 314 : tip.x + 14),
                        top: Math.max(8, tip.y + 200 > window.innerHeight ? tip.y - 200 : tip.y + 14),
                    }}
                >
                    {tip.body}
                </div>
            )}
        </>
    );
}
