// Grid, ticks and axis names shared by the measured-run charts.

export interface Pad { l: number; r: number; t: number; b: number }
export interface Frame { w: number; h: number; pad: Pad }

export const ticks = (max: number, n = 5) => Array.from({ length: n + 1 }, (_, i) => (max * i) / n);
const tickText = (v: number) => (v >= 100 ? v.toFixed(0) : String(Number(v.toPrecision(3))));

export function Axes({ frame: { w, h, pad }, xTicks, yTicks, x, y, xLabel, yLabel, xText = tickText }: {
    frame: Frame;
    xTicks: number[]; yTicks: number[]; x: (v: number) => number; y: (v: number) => number;
    xLabel: string; yLabel: string; xText?: (v: number) => string;
}) {
    const midX = pad.l + (w - pad.l - pad.r) / 2;
    const midY = pad.t + (h - pad.t - pad.b) / 2;
    return <g className="bm-axes">
        {yTicks.map((t) => <g key={`y${t}`}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className="bm-grid" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end">{tickText(t)}</text>
        </g>)}
        {xTicks.map((t) => <text key={`x${t}`} x={x(t)} y={h - pad.b + 16} textAnchor="middle">{xText(t)}</text>)}
        <text x={midX} y={h - 4} textAnchor="middle" className="bm-axis-label">{xLabel}</text>
        <text x={12} y={midY} textAnchor="middle" className="bm-axis-label" transform={`rotate(-90 12 ${midY})`}>{yLabel}</text>
    </g>;
}
