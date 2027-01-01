import type { CSSProperties, ReactNode } from "react";
import type { CategorySlug } from "../../../../src/catalog";
import { type PricePoint, percent, yearFraction } from "../../../../src/prices";
import { InfoTip } from "../../components/ui/InfoTip";

// One fixed colour per type; its name always stands beside it.
const TYPE_COLOR: Record<CategorySlug, string> = {
    qdd_proprioceptive: "#4dabf7",
    integrated_joint: "#51cf66",
    smart_servo: "#ffb547",
    harmonic_precision: "#ff6b9a",
    frameless_driver: "#9775fa",
    driver_board: "#ff922b",
    linear_actuator: "#ffe066",
    cycloidal_premium: "#66d9e8",
};

export const swatch = (category: CategorySlug) => ({ "--type": TYPE_COLOR[category] }) as CSSProperties;

// "▲ 35%", "▼ 12%" or "Same". Cheaper is cyan; the arrow and the hidden words carry it too.
export function Delta({ change }: { change: number }) {
    if (change === 0) return <span className="pr-delta is-same">Same</span>;
    const up = change > 0;
    return (
        <span className={`pr-delta ${up ? "is-up" : "is-down"}`}>
            <i aria-hidden="true">{up ? "▲" : "▼"}</i>
            <span className="pr-sr">{up ? "up " : "down "}</span>
            {percent(change)}
        </span>
    );
}

// The method behind every change figure, once per view.
export function ChangeTip({ children }: { children?: ReactNode }) {
    return (
        <InfoTip label="How price changes are counted">
            <span>We compare a price only with an older price of the same product, on the same shop page, at least a year apart, and each seen on two or more days.</span>
            <span>A new shop, version, warehouse or a one-week sale does not count as a change.</span>
            {children}
        </InfoTip>
    );
}

export function TorqueTip() {
    return (
        <InfoTip label="What torque means">
            <span>Torque is turning force, in newton metres (N·m). 1 N·m holds about 100 g at the end of a 1 m arm.</span>
            <span>Price per unit of torque is the price divided by the peak torque, so big and small actuators can be compared.</span>
        </InfoTip>
    );
}

// Comparable prices as a small step line on the calendar from `from` to `to`.
export function Spark({ line, from, to, width = 120, height = 28 }: { line: readonly PricePoint[]; from: number; to: number; width?: number; height?: number }) {
    const last = line.at(-1);
    if (!last || line.length < 2) return null;
    const vs = line.map((p) => p.originalPrice);
    const lo = Math.min(...vs);
    const hi = Math.max(...vs);
    const x = (p: PricePoint) => 3 + ((yearFraction(p.date) - from) / (to - from)) * (width - 6);
    const y = (p: PricePoint) => (hi === lo ? height / 2 : height - 4 - ((p.originalPrice - lo) / (hi - lo)) * (height - 8));
    const d = line.map((p, i) => (i === 0 ? `M${x(p)},${y(p)}` : `H${x(p)}V${y(p)}`)).join("");
    return (
        <svg className="pr-mini" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
            <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" />
            <circle cx={x(last)} cy={y(last)} r="2.5" fill="currentColor" />
        </svg>
    );
}
