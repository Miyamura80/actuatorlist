import type { KeyboardEvent } from "react";
import { CompanyLogo } from "../CompanyLogo";
import "../market/projected.css";

// The money-raised treemap shared by /startups and /metals/startups: one tile
// per company sized by a figure, optionally clustered into nested treemaps
// per group, with undisclosed figures drawn as small hatched tiles. Styles
// live in pages/startups.css (su-*).

export interface TreemapItem {
    id: string;
    name: string;
    // null: undisclosed; the tile keeps the company on the map at a stub size.
    value: number | null;
    valueText: string;
    color: string;
    // Cluster key when grouped.
    group: string;
    // Hover text.
    title: string;
    // A real logo can load for `id`.
    logo: boolean;
}

// An undisclosed figure still gets a tile so the company stays on the map,
// at this share of the smallest disclosed value (or of the canvas when none is).
const UNDISCLOSED_SHARE = 0.25;
// Gap between nested group treemaps, in viewBox units.
const GROUP_GAP = 4;

interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

type Tile = TreemapItem & Rect;

// Squarified treemap (Bruls, Huizing, van Wijk): lay rows along the short side,
// adding items while the worst aspect ratio in the row keeps improving.
export function squarify<T extends { area: number }>(items: T[], x: number, y: number, w: number, h: number): (T & Rect)[] {
    const out: (T & Rect)[] = [];
    let rest = [...items].sort((a, b) => b.area - a.area);
    while (rest.length) {
        const side = Math.min(w, h);
        const worst = (row: T[]) => {
            const sum = row.reduce((t, r) => t + r.area, 0);
            const max = Math.max(...row.map((r) => r.area));
            const min = Math.min(...row.map((r) => r.area));
            return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
        };
        let row = [rest[0] as T];
        let i = 1;
        while (i < rest.length && worst([...row, rest[i] as T]) <= worst(row)) {
            row = [...row, rest[i] as T];
            i++;
        }
        rest = rest.slice(i);
        const sum = row.reduce((t, r) => t + r.area, 0);
        const thick = sum / side;
        let offset = 0;
        for (const r of row) {
            const len = r.area / thick;
            out.push(w >= h ? { ...r, x, y: y + offset, w: thick, h: len } : { ...r, x: x + offset, y, w: len, h: thick });
            offset += len;
        }
        if (w >= h) {
            x += thick;
            w -= thick;
        } else {
            y += thick;
            h -= thick;
        }
    }
    return out;
}

// Groups in order of their disclosed total, members keeping list order.
export function groupItems<T>(items: readonly T[], key: (t: T) => string, value: (t: T) => number | null): { key: string; members: T[]; total: number }[] {
    const map = new Map<string, T[]>();
    for (const t of items) map.set(key(t), [...(map.get(key(t)) ?? []), t]);
    return [...map.entries()]
        .map(([k, members]) => ({ key: k, members, total: members.reduce((s, m) => s + (value(m) ?? 0), 0) }))
        .sort((a, b) => b.total - a.total);
}

function layout(items: TreemapItem[], W: number, H: number, grouped: boolean): Tile[] {
    const known = items.map((i) => i.value).filter((v): v is number => v !== null);
    const stub = known.length ? Math.min(...known) * UNDISCLOSED_SHARE : 1;
    const area = (i: TreemapItem) => i.value ?? stub;
    const fill = (members: TreemapItem[], r: Rect): Tile[] => {
        const scale = (r.w * r.h) / members.reduce((t, i) => t + area(i), 0);
        return squarify(members.map((i) => ({ ...i, area: area(i) * scale })), r.x, r.y, r.w, r.h);
    };
    if (!grouped) return fill(items, { x: 0, y: 0, w: W, h: H });
    // Two levels: groups share the canvas by their total, then each group's
    // members share its rectangle, inset so the black gap reads as a border.
    const groups = groupItems(items, (i) => i.group, (i) => i.value).map((g) => ({
        members: g.members,
        area: g.members.reduce((t, i) => t + area(i), 0),
    }));
    const total = groups.reduce((t, g) => t + g.area, 0);
    return squarify(groups.map((g) => ({ ...g, area: (g.area * W * H) / total })), 0, 0, W, H).flatMap((g) =>
        fill(g.members, {
            x: g.x + GROUP_GAP / 2,
            y: g.y + GROUP_GAP / 2,
            w: Math.max(1, g.w - GROUP_GAP),
            h: Math.max(1, g.h - GROUP_GAP),
        }),
    );
}

// Shorten a label to the characters that fit `room` px at `charPx` per glyph.
function fit(text: string, room: number, charPx: number): string {
    const max = Math.floor(room / charPx);
    if (text.length <= max) return text;
    return max < 4 ? "" : `${text.slice(0, max - 1)}…`;
}

export function FundingTreemap({
    id,
    caption,
    items,
    W,
    H,
    grouped,
    turnLabels = false,
    projected = false,
    focus,
    setFocus,
    onSelect,
}: {
    // Unique per treemap on the page, for pattern and clip ids.
    id: string;
    caption: string;
    items: TreemapItem[];
    W: number;
    H: number;
    grouped: boolean;
    // Run the label down tall tiles that are too narrow for it.
    turnLabels?: boolean;
    // A forecast: hatched tiles in the same hues, and "projected" for readers.
    projected?: boolean;
    focus: string | null;
    setFocus: (id: string | null) => void;
    // Makes each tile a button that opens the company's panel.
    onSelect?: (id: string) => void;
}) {
    const tiles = layout(items, W, H, grouped);
    return (
        <figure className="su-map">
            <figcaption>{caption}</figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} role={onSelect ? "group" : "img"} aria-label={`Treemap of ${caption.toLowerCase()}${projected ? ", projected" : ""}`}>
                <defs>
                    <pattern id={`su-hatch-${id}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="8" stroke="var(--line-strong)" strokeWidth="2" />
                    </pattern>
                    {projected &&
                        tiles.map((t) => (
                            <pattern key={t.id} id={`su-later-${id}-${t.id}`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                <rect width="14" height="14" fill={t.color} fillOpacity="0.2" />
                                <line x1="0" y1="0" x2="0" y2="14" stroke={t.color} strokeOpacity="0.6" strokeWidth="6" />
                            </pattern>
                        ))}
                </defs>
                {tiles.map((t) => {
                    const known = t.value !== null;
                    const dim = focus !== null && focus !== t.id;
                    const clip = `su-clip-${id}-${t.id}`;
                    const logo = t.logo && t.w > 120 && t.h > 70;
                    const textX = t.x + (logo ? 56 : 16);
                    // Big figures only where the whole value fits at that size.
                    const roomy = known && t.h > 100 && t.valueText.length * 23 <= t.w - 24;
                    // Tiles too small for a label rely on the hover title and the list below.
                    const name = t.h >= 46 ? fit(t.name, t.x + t.w - textX - 8, 14) : "";
                    const short = t.h >= 72 ? fit(t.valueText, t.w - 24, roomy ? 23 : 12) : "";
                    // A cut-off number reads as a wrong one.
                    const value = turnLabels && short !== t.valueText ? "" : short;
                    const turned = turnLabels && t.w >= 36 && t.name.length * 14 > t.w - 24 && t.h > t.w * 1.5 && fit(t.name, t.h - 32, 14) === t.name;
                    return (
                        <g
                            key={t.id}
                            className={`su-tile${dim ? " dim" : ""}${projected ? " is-projected" : ""}${onSelect ? " opens" : ""}`}
                            tabIndex={0}
                            {...(onSelect && {
                                role: "button",
                                "aria-haspopup": "dialog" as const,
                                "aria-label": t.title,
                                onClick: () => onSelect(t.id),
                                onKeyDown: (e: KeyboardEvent) => {
                                    if (e.key !== "Enter" && e.key !== " ") return;
                                    e.preventDefault();
                                    onSelect(t.id);
                                },
                            })}
                            onMouseEnter={() => setFocus(t.id)}
                            onMouseLeave={() => setFocus(null)}
                            onFocus={() => setFocus(t.id)}
                            onBlur={() => setFocus(null)}
                        >
                            <title>{projected ? `${t.title}, projected` : t.title}</title>
                            <rect
                                x={t.x + 1}
                                y={t.y + 1}
                                width={Math.max(0, t.w - 2)}
                                height={Math.max(0, t.h - 2)}
                                fill={known ? (projected ? `url(#su-later-${id}-${t.id})` : t.color) : `url(#su-hatch-${id})`}
                                fillOpacity={known && !projected ? 0.9 : 1}
                                stroke={known ? (projected ? t.color : "none") : "var(--line-strong)"}
                                strokeWidth={known && projected ? 2 : undefined}
                                strokeDasharray={known ? (projected ? "9 6" : undefined) : "4 4"}
                            />
                            <clipPath id={clip}>
                                <rect x={t.x} y={t.y} width={t.w} height={t.h} />
                            </clipPath>
                            {logo && (
                                <foreignObject x={t.x + 14} y={t.y + 12} width={30} height={30}>
                                    <CompanyLogo name={t.id} size={30} className="su-tile-logo" />
                                </foreignObject>
                            )}
                            {turned ? (
                                <text transform={`translate(${t.x + t.w / 2} ${t.y + 16}) rotate(90)`} dominantBaseline="middle" className="su-name">
                                    {fit(`${t.name} ${t.valueText}`, t.h - 32, 14) === `${t.name} ${t.valueText}` ? `${t.name} ${t.valueText}` : t.name}
                                </text>
                            ) : (
                                <>
                                    <text clipPath={`url(#${clip})`} x={textX} y={t.y + 36} className={`su-name${known ? "" : " muted"}`}>
                                        {name}
                                    </text>
                                    <text
                                        clipPath={`url(#${clip})`}
                                        x={t.x + 16}
                                        y={t.y + (roomy ? 80 : 62)}
                                        className={`su-value${known ? "" : " muted"}${roomy ? " big" : ""}`}
                                    >
                                        {value}
                                    </text>
                                </>
                            )}
                        </g>
                    );
                })}
            </svg>
        </figure>
    );
}

export interface GroupPill<G extends string> {
    id: G;
    label: string;
    // 24x24 stroke path.
    icon: string;
}

export interface LegendEntry {
    key: string;
    label: string;
    color: string;
    figure: string;
    title?: string;
}

// The "colour by" pills with the legend for the lit one. Pressing the lit
// pill returns to `rest` (per-company colour), which has no legend.
export function GroupControls<G extends string>({
    pills,
    group,
    rest,
    setGroup,
    legend,
    legendLabel,
}: {
    pills: GroupPill<G>[];
    group: G;
    rest: G;
    setGroup: (g: G) => void;
    legend: LegendEntry[];
    legendLabel: string;
}) {
    return (
        <div className="su-controls">
            {group !== rest && (
                <ul className="su-legend" aria-label={legendLabel}>
                    {legend.map((g) => (
                        <li key={g.key} title={g.title}>
                            <i className="su-swatch" style={{ background: g.color }} />
                            <span className="su-legend-name">{g.label}</span>
                            <span className="su-fig">{g.figure}</span>
                        </li>
                    ))}
                </ul>
            )}
            <div className="su-pills" role="group" aria-label="Colour by">
                {pills.map((p) => (
                    <button key={p.id} type="button" className="su-pill" aria-pressed={group === p.id} onClick={() => setGroup(group === p.id ? rest : p.id)}>
                        <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
                            <path d={p.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                        </svg>
                        {p.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

// Stacked layers and a globe: the two pills both pages offer.
export const PILL_ICONS = {
    layers: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
    globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3C9.5 5.5 8.2 8.5 8.2 12s1.3 6.5 3.8 9",
} as const;

// One pale fill per company, assigned in list order so neighbours differ.
export const TILE_PALETTE = [
    "#ffb3c7", "#8fb4ff", "#ffc48a", "#b9f2a1", "#d4b8ff", "#8de0d6",
    "#ffe08a", "#f5a8e0", "#a8d8ff", "#c8e88f", "#ffb59e", "#b0c4ff",
    "#9fe8b8", "#e8c8a0", "#c9b3ff", "#f0d0ff",
];
export const paletteAt = (i: number): string => TILE_PALETTE[i % TILE_PALETTE.length] as string;
