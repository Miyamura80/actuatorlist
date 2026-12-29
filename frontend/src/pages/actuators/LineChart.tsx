import { useEffect, useMemo, useRef, useState } from "react";
import { gearboxOnlyIds, isRankable } from "../../../../src/catalog/evidence";
import { ActuatorThumb } from "../../components/ActuatorThumb";
import { COLUMN_MAP, withUnit } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import { type Actuator, CATEGORY_MAP } from "../../types";
import type { Axis } from "./axes";
import { type ChartLayout, layoutChart } from "./chart-layout";
import { PartLink } from "./PartLink";

interface Props {
    axis: Axis;
    // The parts left after filtering, and the ones among them nothing beats.
    shown: Actuator[];
    line: Actuator[];
    // The parts the table has a row for.
    listed: Set<Actuator>;
    // A search fades the rest instead of moving the line.
    faded: (a: Actuator) => boolean;
    // The part pointed at here or in the table.
    hot: string | null;
    onHot: (id: string | null) => void;
    onOpen: (a: Actuator) => void;
}

const hue = (a: Actuator) => ({ "--hue": CATEGORY_MAP[a.category].hue }) as React.CSSProperties;
const TORQUE = COLUMN_MAP.peak_torque_nm;

// Peak torque against weight, price or speed. The parts nothing else beats are
// photos joined by a line; every other part is a dot.
export function LineChart({ axis, shown, line, listed, faded, hot, onHot, onOpen }: Props) {
    const box = useRef<HTMLElement>(null);
    // Drawn once the width is known; the prerendered page holds its place.
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const measure = () => setWidth(el.clientWidth);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const chart = useMemo(
        () => (width > 0 ? layoutChart(ACTUATORS, shown, line, axis, width) : null),
        [shown, line, axis, width],
    );
    const [tip, setTip] = useState<Actuator | null>(null);
    const point = (a: Actuator | null) => {
        setTip(a);
        onHot(a?.id ?? null);
    };
    const ring = chart?.dots.find((d) => d.a.id === hot);
    const mark = (a: Actuator) => ({
        actuator: a,
        onOpen,
        "aria-label": `${a.name}, ${withUnit(TORQUE, a)}, ${withUnit(axis.column, a)}`,
        "data-hot": hot === a.id || undefined,
        "data-faded": faded(a) || undefined,
        onMouseEnter: () => point(a),
        onMouseLeave: () => point(null),
        onFocus: () => point(a),
        onBlur: () => point(null),
    });

    return (
        <section className="ac-plot" ref={box} aria-label={`Peak torque against ${axis.column.label.toLowerCase()}`}>
            {chart && (
                <>
                    <Canvas chart={chart} axis={axis} tip={tip} />
                    {chart.dots.map(({ a, x, y }) => {
                        // The table reaches its parts by keyboard, so only a dot with no row is a tab stop.
                        return <PartLink key={a.id} {...mark(a)} className="ac-dot" tabIndex={listed.has(a) ? -1 : undefined} style={{ ...hue(a), left: x - chart.dot / 2, top: y - chart.dot / 2, width: chart.dot, height: chart.dot }} />;
                    })}
                    {chart.heroes.map(({ a, at }) => (
                        <i key={a.id} className="ac-pin" style={{ left: at.x, top: at.y }} />
                    ))}
                    {chart.heroes.map(({ a, x, y }) => (
                        <PartLink key={a.id} {...mark(a)} className="ac-hero" style={{ ...hue(a), left: x, top: y, width: chart.photo }}>
                            <span className="ac-tile"><ActuatorThumb actuator={a} /></span>
                            {!chart.small && <span className="ac-hero-name">{a.name}</span>}
                        </PartLink>
                    ))}
                    {ring && <i className="ac-ring" style={{ ...hue(ring.a), left: ring.x - chart.dot / 2, top: ring.y - chart.dot / 2, width: chart.dot, height: chart.dot }} />}
                    {tip && <TrueSpot chart={chart} a={tip} />}
                    {tip && <Tip chart={chart} axis={axis} a={tip} />}
                </>
            )}
        </section>
    );
}

function Canvas({ chart, axis, tip }: { chart: ChartLayout; axis: Axis; tip: Actuator | null }) {
    const { width, height, margin, small } = chart;
    const rival = tip && isRankable(tip) ? chart.rival(tip) : null;
    const from = tip && chart.place(tip);
    const to = rival && chart.place(rival);
    return (
        <svg height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            {chart.ticks.x.map(({ v, at }) => (
                <g key={v}>
                    <path className="ac-grid" d={`M${at} ${margin.t}V${height - margin.b}`} />
                    {/* A phone has room for every other label. */}
                    {!(small && String(v).startsWith("3")) && (
                        <text x={at} y={height - margin.b + 18} textAnchor="middle">{axis.tick(v)}</text>
                    )}
                </g>
            ))}
            {chart.ticks.y.map(({ v, at }) => (
                <g key={v}>
                    <path className="ac-grid" d={`M${margin.l} ${at}H${width - margin.r}`} />
                    <text x={margin.l - 9} y={at + 4} textAnchor="end">{v.toLocaleString("en-US")}</text>
                </g>
            ))}
            <text className="ac-axis" x={width - margin.r} y={height - 7} textAnchor="end">
                {axis.column.label}{axis.key === "speed" ? ", rpm" : ""} →
            </text>
            <text className="ac-axis" x={10} y={16}>↑ Peak torque, N·m</text>
            <path className="ac-area" d={chart.area} />
            <path className="ac-line" d={chart.line} />
            {chart.heroes.map(({ a, x, y, at }) => (
                <path key={a.id} className="ac-lead" d={`M${x} ${y}L${at.x} ${at.y}`} />
            ))}
            {from && to && <path className="ac-why" d={`M${from.x} ${from.y}L${to.x} ${to.y}`} />}
        </svg>
    );
}

// A crowded dot sits beside its real place; pointing at it shows which.
function TrueSpot({ chart, a }: { chart: ChartLayout; a: Actuator }) {
    const dot = chart.dots.find((d) => d.a === a);
    if (!dot || (dot.x === dot.at.x && dot.y === dot.at.y)) return null;
    return (
        <svg className="ac-moved" height={chart.height} viewBox={`0 0 ${chart.width} ${chart.height}`} aria-hidden="true">
            <path d={`M${dot.x} ${dot.y}L${dot.at.x} ${dot.at.y}`} />
            <circle cx={dot.at.x} cy={dot.at.y} r="3.5" />
        </svg>
    );
}

function Tip({ chart, axis, a }: { chart: ChartLayout; axis: Axis; a: Actuator }) {
    const { x, y } = chart.place(a);
    const rival = chart.rival(a);
    const across = x > chart.width - 260 ? { right: chart.width - x + 16 } : { left: x + 16 };
    return (
        <div className="ac-tip" style={{ ...across, top: Math.min(chart.height - 90, y + 12) }}>
            <b>{a.name}</b>
            <span>{withUnit(TORQUE, a)} · {withUnit(axis.column, a)}</span>
            {isRankable(a) ? rival && <small>Beaten by {rival.name}</small> : <small>Not ranked: {gearboxOnlyIds.has(a.id) ? "gearbox only" : "specs not verified"}</small>}
        </div>
    );
}
