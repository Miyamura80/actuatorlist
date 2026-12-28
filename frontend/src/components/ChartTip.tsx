import type { ReactNode } from "react";

// The readout beside a hovered or focused chart mark. Positioned in percent of
// the chart's viewBox, so it tracks the mark at any rendered size.
export function ChartTip({ x, y, w, h, title, children }: { x: number; y: number; w: number; h: number; title: string; children: ReactNode }) {
    return (
        <div className="chart-tip" data-flip={x > w * 0.7} style={{ left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }} aria-hidden="true">
            <b>{title}</b>
            {children}
        </div>
    );
}
