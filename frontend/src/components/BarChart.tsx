import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { activation } from "../lib/svg-link";
import { CompanyLogo } from "./CompanyLogo";

export interface BarItem {
    id: string;
    name: string;
    value: number;
    display: string;
    flag: string | null;
    color: string;
    // Company behind the item, read when the chart draws `logos`.
    maker?: string;
    country?: string | null;
    // Tooltip and screen-reader label, when the name and maker do not say enough.
    title?: string;
    // Outline only, for a value with little evidence behind it.
    hollow?: boolean;
}

interface Props {
    items: BarItem[];
    onSelect?: (id: string) => void;
    // Log-scale bar heights, for values spanning orders of magnitude
    // (robot prices run from hundreds to tens of thousands of dollars).
    log?: boolean;
    // Draw the maker's logo under each bar and name the maker in the label.
    logos?: boolean;
    // Country flag under each bar, below the logo when there is one.
    flags?: boolean;
    // Accessible name of the chart.
    label?: string;
}

const SLOT = 46;
const MIN_PAD = 8;
const TOP = 22;
const BAR_H = 150;
const FLAG_Y = 16; // flag text baseline, below the bars
const NAME_Y = 26; // name anchor, below the bars
// Logos are drawn close to the slot width: the cards scale these charts to
// about half size, which leaves a mark of roughly 20px on screen.
const LOGO = 36;
const LOGO_Y = 7;
const LOGO_FLAG_Y = LOGO_Y + LOGO + 21;
const NAME_ANGLE = 55; // degrees, rotated counter-clockwise
const NAME_MAX_CHARS = 24;
// Generous average glyph width for the 10.5px .bar-name font, so the padding
// errs on the side of a little extra room rather than clipping.
const NAME_CHAR_W = 6.2;
// Cap height of the name font: once rotated, the glyph tops reach further
// left than the baseline does.
const NAME_ASCENT = 8;

const COS = Math.cos((NAME_ANGLE * Math.PI) / 180);
const SIN = Math.sin((NAME_ANGLE * Math.PI) / 180);

// Long names would push the label band far past the bars; cut them and keep
// the full name in a <title> tooltip.
export function barLabel(name: string): string {
    return name.length > NAME_MAX_CHARS ? `${name.slice(0, NAME_MAX_CHARS - 1).trimEnd()}…` : name;
}

// Where the flag and the name sit below the bars for a given set of marks.
export function markOffsets(logos: boolean, flags: boolean): { flagY: number; nameY: number } {
    if (!logos) return { flagY: FLAG_Y, nameY: NAME_Y };
    return { flagY: LOGO_FLAG_Y, nameY: (flags ? LOGO_FLAG_Y : LOGO_Y + LOGO) + 12 };
}

// "RobStride 04 by RobStride, China": tooltip and screen-reader label.
function fullLabel(it: BarItem, logos: boolean, flags: boolean): string {
    if (it.title) return it.title;
    if (!logos || !it.maker) return it.name;
    return `${it.name} by ${it.maker}${flags && it.country ? `, ${it.country}` : ""}`;
}

// Rotated names hang down and to the left of their bar, so the first bars'
// labels can reach past x = 0. Estimate the left pad and the label band from
// the labels themselves; BarChart then corrects this against the rendered text.
export function barLayout(names: string[], nameY = NAME_Y): { padL: number; labelH: number } {
    let padL = MIN_PAD;
    let drop = 0;
    names.forEach((name, i) => {
        const w = barLabel(name).length * NAME_CHAR_W;
        const reach = w * COS + NAME_ASCENT * SIN + MIN_PAD - (i * SLOT + SLOT / 2);
        padL = Math.max(padL, reach);
        drop = Math.max(drop, w * SIN);
    });
    return { padL: Math.ceil(padL), labelH: Math.ceil(nameY + drop + MIN_PAD * 2) };
}

// Vertical bar chart: value above each bar; logo and/or flag, then the rotated
// name below.
// Sized by item count and scrolled horizontally by its container when wide.
export function BarChart({ items, onSelect, log = false, logos = false, flags = true, label }: Props) {
    const svgRef = useRef<SVGSVGElement>(null);
    const max = Math.max(...items.map((i) => i.value), 1);
    // On a log scale the smallest bar keeps a stub of a quarter decade.
    const lo = Math.log10(Math.min(...items.map((i) => i.value), max)) - 0.25;
    const frac = (v: number) =>
        log ? (Math.log10(v) - lo) / (Math.log10(max) - lo) : v / max;
    const { flagY, nameY } = markOffsets(logos, flags);
    const { padL: PAD_L, labelH } = useFittedLayout(
        items.map((i) => i.name),
        nameY,
        svgRef,
    );
    const PAD_R = MIN_PAD;
    const width = PAD_L + PAD_R + items.length * SLOT;
    const height = TOP + BAR_H + labelH;
    const baseY = TOP + BAR_H;

    return (
        <svg
            ref={svgRef}
            className="barchart"
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            // An img hides its children from screen readers, and with logos the
            // bars' labels are the only place the maker is written out.
            role={logos ? "group" : "img"}
            aria-label={label}
        >
            {[0.25, 0.5, 0.75, 1].map((g) => (
                <line
                    key={g}
                    x1={PAD_L}
                    x2={width - PAD_R}
                    y1={baseY - g * BAR_H}
                    y2={baseY - g * BAR_H}
                    className="grid"
                />
            ))}
            {items.map((it, i) => {
                const h = Math.max(2, frac(it.value) * BAR_H);
                const x = PAD_L + i * SLOT;
                const cx = x + SLOT / 2;
                const barW = 30;
                const full = fullLabel(it, logos, flags);
                return (
                    <g
                        key={it.id}
                        className="bar-g"
                        {...(onSelect ? activation(full, () => onSelect(it.id)) : {})}
                    >
                        {logos && <title>{full}</title>}
                        <rect
                            x={cx - barW / 2}
                            y={baseY - h}
                            width={barW}
                            height={h}
                            className={it.hollow ? "bar is-hollow" : "bar"}
                            style={it.hollow ? { fill: "transparent", stroke: it.color } : { fill: it.color }}
                        />
                        <text x={cx} y={baseY - h - 6} className="bar-val" textAnchor="middle">
                            {it.display}
                        </text>
                        {logos && it.maker && (
                            <foreignObject x={cx - LOGO / 2} y={baseY + LOGO_Y} width={LOGO} height={LOGO}>
                                <CompanyLogo name={it.maker} size={LOGO} />
                            </foreignObject>
                        )}
                        {flags && (
                            <text
                                x={cx}
                                y={baseY + flagY}
                                className={logos ? "bar-flag bar-flag-lg" : "bar-flag"}
                                textAnchor="middle"
                            >
                                {it.flag ?? ""}
                            </text>
                        )}
                        <text
                            x={cx}
                            y={baseY + nameY}
                            className="bar-name"
                            textAnchor="end"
                            transform={`rotate(-${NAME_ANGLE} ${cx} ${baseY + nameY})`}
                        >
                            <title>{full}</title>
                            {barLabel(it.name)}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

interface Fit {
    key: string;
    padL: number;
    labelH: number;
}

// Glyph widths vary by font and name ("W" vs "1"), so the estimate can be a
// few px short. After render, measure the rotated names and grow the left pad
// and label band until every name sits MIN_PAD inside the SVG.
function useFittedLayout(
    names: string[],
    nameY: number,
    svgRef: React.RefObject<SVGSVGElement | null>,
): { padL: number; labelH: number } {
    const key = [nameY, ...names].join("\u0000");
    const [fit, setFit] = useState<Fit | null>(null);
    const layout = fit?.key === key ? fit : { key, ...barLayout(names, nameY) };
    const current = useRef(layout);
    current.current = layout;

    const measure = () => {
        const svg = svgRef.current;
        if (!svg) return;
        const box = svg.getBoundingClientRect();
        const viewW = svg.viewBox.baseVal.width;
        const viewH = svg.viewBox.baseVal.height;
        if (!box.width || !viewW) return;
        const scale = viewW / box.width;
        let left = Number.POSITIVE_INFINITY;
        let bottom = Number.NEGATIVE_INFINITY;
        for (const t of svg.querySelectorAll(".bar-name")) {
            const r = t.getBoundingClientRect();
            left = Math.min(left, (r.left - box.left) * scale);
            bottom = Math.max(bottom, (r.bottom - box.top) * scale);
        }
        if (!Number.isFinite(left)) return;
        const prev = current.current;
        const padL = Math.max(MIN_PAD, Math.ceil(prev.padL + MIN_PAD - left));
        const labelH = Math.ceil(prev.labelH + bottom + MIN_PAD - viewH);
        if (padL > prev.padL || labelH > prev.labelH) {
            setFit({
                key: prev.key,
                padL: Math.max(padL, prev.padL),
                labelH: Math.max(labelH, prev.labelH),
            });
        }
    };

    // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the names or marks change
    useLayoutEffect(measure, [key, layout.padL, layout.labelH]);
    // Web fonts can land after the first paint and widen the names.
    // biome-ignore lint/correctness/useExhaustiveDependencies: once per layout key
    useEffect(() => {
        let live = true;
        document.fonts?.ready.then(() => live && measure());
        return () => {
            live = false;
        };
    }, [key]);

    return layout;
}
