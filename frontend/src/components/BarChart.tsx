import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { activation } from "../lib/svg-link";

export interface BarItem {
    id: string;
    name: string;
    value: number;
    display: string;
    flag: string | null;
    color: string;
}

interface Props {
    items: BarItem[];
    onSelect?: (id: string) => void;
    onPreview?: (index: number) => void;
    // Log-scale bar heights, for values spanning orders of magnitude
    // (robot prices run from hundreds to tens of thousands of dollars).
    log?: boolean;
}

const SLOT = 46;
const MIN_PAD = 8;
const TOP = 22;
const BAR_H = 150;
const NAME_Y = 26; // name anchor, below the baseline
const NAME_ANGLE = 55; // degrees, rotated counter-clockwise
const NAME_MAX_CHARS = 24;
// Generous average glyph width for the 12px .bar-name font, so the padding
// errs on the side of a little extra room rather than clipping.
const NAME_CHAR_W = 7;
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

// Rotated names hang down and to the left of their bar, so the first bars'
// labels can reach past x = 0. Estimate the left pad and the label band from
// the labels themselves; BarChart then corrects this against the rendered text.
export function barLayout(names: string[]): { padL: number; labelH: number } {
    let padL = MIN_PAD;
    let drop = 0;
    names.forEach((name, i) => {
        const w = barLabel(name).length * NAME_CHAR_W;
        const reach = w * COS + NAME_ASCENT * SIN + MIN_PAD - (i * SLOT + SLOT / 2);
        padL = Math.max(padL, reach);
        drop = Math.max(drop, w * SIN);
    });
    return { padL: Math.ceil(padL), labelH: Math.ceil(NAME_Y + drop + MIN_PAD * 2) };
}

// Vertical bar chart: value above each bar, flag + rotated name below.
// Sized by item count and scrolled horizontally by its container when wide.
export function BarChart({ items, onSelect, onPreview, log = false }: Props) {
    const svgRef = useRef<SVGSVGElement>(null);
    const max = Math.max(...items.map((i) => i.value), 1);
    // On a log scale the smallest bar keeps a stub of a quarter decade.
    const lo = Math.log10(Math.min(...items.map((i) => i.value), max)) - 0.25;
    const frac = (v: number) =>
        log ? (Math.log10(v) - lo) / (Math.log10(max) - lo) : v / max;
    const { padL: PAD_L, labelH } = useFittedLayout(
        items.map((i) => i.name),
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
            role={onSelect ? "group" : "img"}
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
                return (
                    <g
                        key={it.id}
                        className="bar-g"
                        color={it.color}
                        onMouseEnter={() => onPreview?.(i)}
                        onMouseLeave={() => onPreview?.(0)}
                        onFocus={() => onPreview?.(i)}
                        onBlur={() => onPreview?.(0)}
                        {...(onSelect ? activation(`${it.name}, ${it.display}`, () => onSelect(it.id)) : {})}
                    >
                        <rect
                            x={cx - barW / 2}
                            y={baseY - h}
                            width={barW}
                            height={h}
                            className="bar"
                        />
                        <rect x={cx - barW / 2} y={baseY - h} width={barW} height={Math.min(3, h)} fill={it.color} />
                        <text x={cx} y={baseY - h - 6} className="bar-val" textAnchor="middle">
                            {it.display}
                        </text>
                        <text x={cx} y={baseY + 16} className="bar-flag" textAnchor="middle">
                            {it.flag ?? ""}
                        </text>
                        <text
                            x={cx}
                            y={baseY + NAME_Y}
                            className="bar-name"
                            textAnchor="end"
                            transform={`rotate(-${NAME_ANGLE} ${cx} ${baseY + NAME_Y})`}
                        >
                            <title>{it.name}</title>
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
    svgRef: React.RefObject<SVGSVGElement | null>,
): { padL: number; labelH: number } {
    const key = names.join("\u0000");
    const [fit, setFit] = useState<Fit | null>(null);
    const { padL, labelH } = fit?.key === key ? fit : barLayout(names);

    const measure = useCallback(() => {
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
        const extraLeft = Math.ceil(MIN_PAD - left);
        const extraHeight = Math.ceil(bottom + MIN_PAD - viewH);
        if (extraLeft > 0 || extraHeight > 0) {
            setFit({
                key,
                padL: padL + Math.max(0, extraLeft),
                labelH: labelH + Math.max(0, extraHeight),
            });
        }
    }, [key, padL, labelH, svgRef]);

    useLayoutEffect(measure, [measure]);
    // Web fonts can land after the first paint and widen the names.
    useEffect(() => {
        let live = true;
        document.fonts?.ready.then(() => live && measure());
        return () => {
            live = false;
        };
    }, [measure]);

    return { padL, labelH };
}
