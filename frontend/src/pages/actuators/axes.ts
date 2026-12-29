import { isRankable } from "../../../../src/catalog/evidence";
import { COLUMN_MAP, type ColumnDef } from "../../lib/columns";
import { beats, paretoFront } from "../../lib/pareto";
import type { Actuator } from "../../types";

export type AxisKey = "weight" | "price" | "speed";

// What peak torque is plotted against.
export interface Axis {
    key: AxisKey;
    column: ColumnDef;
    // Short tick label.
    tick: (v: number) => string;
}

export const AXES: Axis[] = [
    { key: "weight", column: COLUMN_MAP.weight_g, tick: (v) => (v < 1000 ? `${v} g` : `${v / 1000} kg`) },
    { key: "price", column: COLUMN_MAP.price_usd, tick: (v) => `$${v.toLocaleString("en-US")}` },
    { key: "speed", column: COLUMN_MAP.max_speed_rpm, tick: (v) => v.toLocaleString("en-US") },
];
export const DEFAULT_AXIS: AxisKey = "price";
export const axisOf = (key: AxisKey): Axis => AXES.find((a) => a.key === key) ?? AXES[1];

export const torque = (a: Actuator) => a.peak_torque_nm ?? 0;
export const across = (axis: Axis, a: Actuator) => axis.column.value(a) ?? 0;

// Log axes: a part needs both figures, above zero, to have a place.
export const plottable = (parts: Actuator[], axis: Axis) => parts.filter((a) => torque(a) > 0 && across(axis, a) > 0);

const cost = (axis: Axis) => (a: Actuator) => (axis.column.higherIsBetter ? -1 : 1) * across(axis, a);

// The parts nothing else beats, left to right. Bare gearboxes and unchecked
// specs are charted but never ranked, as in every other list.
export function bestLine(parts: Actuator[], axis: Axis): Actuator[] {
    const all = plottable(parts, axis).filter(isRankable);
    const on = paretoFront(all, cost(axis), torque);
    return all
        .filter((_, i) => on[i])
        .sort((a, b) => across(axis, a) - across(axis, b) || torque(a) - torque(b));
}

export const beatenBy = (a: Actuator, line: Actuator[], axis: Axis) => line.filter((b) => beats(b, a, cost(axis), torque));
