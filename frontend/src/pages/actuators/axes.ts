import { isRankable } from "../../../../src/catalog/evidence";
import { COLUMN_MAP, type ColumnDef, isLinear } from "../../lib/columns";
import { beats, paretoFront } from "../../lib/pareto";
import type { Actuator } from "../../types";

export type AxisKey = "weight" | "price" | "speed";

// What peak torque, or peak force, is plotted against.
export interface Axis {
    key: AxisKey;
    column: ColumnDef;
    // What is plotted upwards: peak torque, or peak force.
    up: ColumnDef;
    // Short tick label.
    tick: (v: number) => string;
}

export const AXES: Axis[] = [
    { key: "weight", column: COLUMN_MAP.weight_g, up: COLUMN_MAP.peak_torque_nm, tick: (v) => (v < 1000 ? `${v} g` : `${v / 1000} kg`) },
    { key: "price", column: COLUMN_MAP.price_usd, up: COLUMN_MAP.peak_torque_nm, tick: (v) => `$${v.toLocaleString("en-US")}` },
    { key: "speed", column: COLUMN_MAP.max_speed_rpm, up: COLUMN_MAP.peak_torque_nm, tick: (v) => v.toLocaleString("en-US") },
];
export const DEFAULT_AXIS: AxisKey = "price";
// Linear actuators are measured in force and mm/s, so they get a chart of
// their own once nothing else is left on it.
const LINEAR_AXES: Axis[] = AXES.map((a) => ({
    ...a,
    column: a.key === "speed" ? COLUMN_MAP.max_speed_mm_s : a.column,
    up: COLUMN_MAP.peak_force_n,
}));
export const axisOf = (key: AxisKey, linear = false): Axis => {
    const axes = linear ? LINEAR_AXES : AXES;
    return axes.find((a) => a.key === key) ?? axes[1];
};
// Only linear actuators on show, or asked for when nothing matches.
export const onlyLinear = (parts: Actuator[], picks: Record<string, string[]>) =>
    parts.length > 0 ? parts.every(isLinear) : picks.cat?.length === 1 && picks.cat[0] === "linear_actuator";

export const rise = (axis: Axis, a: Actuator) => axis.up.value(a) ?? 0;
export const across = (axis: Axis, a: Actuator) => axis.column.value(a) ?? 0;

// Log axes: a part needs both figures, above zero, to have a place.
export const plottable = (parts: Actuator[], axis: Axis) => parts.filter((a) => rise(axis, a) > 0 && across(axis, a) > 0);

const cost = (axis: Axis) => (a: Actuator) => (axis.column.higherIsBetter ? -1 : 1) * across(axis, a);

// The parts nothing else beats, left to right. Bare gearboxes and unchecked
// specs are charted but never ranked, as in every other list.
export function bestLine(parts: Actuator[], axis: Axis): Actuator[] {
    const all = plottable(parts, axis).filter(isRankable);
    const on = paretoFront(all, cost(axis), (a) => rise(axis, a));
    return all
        .filter((_, i) => on[i])
        .sort((a, b) => across(axis, a) - across(axis, b) || rise(axis, a) - rise(axis, b));
}

export const beatenBy = (a: Actuator, line: Actuator[], axis: Axis) => line.filter((b) => beats(b, a, cost(axis), (p) => rise(axis, p)));
