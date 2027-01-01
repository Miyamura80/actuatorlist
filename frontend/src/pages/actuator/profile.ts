import { gearboxOnlyIds, isRankable } from "../../../../src/catalog/evidence";
import { COLUMN_MAP, type ColumnDef, isLinear } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import type { Actuator } from "../../types";

// The radar's axes, clockwise from the top. Figures that are often missing
// together sit side by side, so a part with gaps still draws one solid piece.
export const AXES = [
    { key: "peak_torque_nm", label: "Peak torque", beats: "higher than" },
    { key: "rated_torque_nm", label: "Rated torque", beats: "higher than" },
    { key: "max_speed_rpm", label: "Speed", beats: "faster than" },
    { key: "weight_g", label: "Lightness", beats: "lighter than" },
    { key: "torque_density_nm_per_kg", label: "Torque density", beats: "higher than" },
    { key: "price_usd", label: "Low price", beats: "cheaper than" },
] as const;

export type AxisKey = (typeof AXES)[number]["key"];

// Fewer peers than this and a position says nothing.
const MIN_PEERS = 4;

// The checked parts of the same type. A bare gearbox has none: its torque does
// not compare with a motor's.
export function peersOf(a: Actuator): Actuator[] {
    if (gearboxOnlyIds.has(a.id)) return [];
    return ACTUATORS.filter((b) => b.category === a.category && b.id !== a.id && isRankable(b));
}

export interface Standing {
    // Share of peers this part is ahead of, 0 to 1; ties count half.
    at: number;
    ahead: number;
    of: number;
}

export function standing(a: Actuator, column: ColumnDef, peers = peersOf(a)): Standing | null {
    const own = column.value(a);
    const others = peers.map(column.value).filter((v): v is number => v !== null);
    if (own === null || others.length < MIN_PEERS) return null;
    const ahead = others.filter((v) => (column.higherIsBetter ? v < own : v > own)).length;
    const level = others.filter((v) => v === own).length;
    return { at: (ahead + level / 2) / others.length, ahead, of: others.length };
}

export function profile(a: Actuator): (Standing | null)[] {
    const peers = peersOf(a);
    return AXES.map((axis) => standing(a, COLUMN_MAP[axis.key], peers));
}

// Where each peer and this part sit on one log scale, 0 to 1.
export function spread(a: Actuator, column: ColumnDef): { own: number; peers: number[] } | null {
    const own = column.value(a);
    const peers = peersOf(a).map(column.value).filter((v): v is number => v !== null && v > 0);
    if (own === null || own <= 0 || peers.length < MIN_PEERS) return null;
    const logs = [own, ...peers].map(Math.log);
    const lo = Math.min(...logs);
    const span = Math.max(...logs) - lo || 1;
    const [at = 0, ...rest] = logs.map((v) => (v - lo) / span);
    return { own: at, peers: rest };
}

// The parts of the same type nearest in peak torque, or force: the ones to weigh it against.
export function nearest(a: Actuator, count = 3): Actuator[] {
    const { value } = COLUMN_MAP[isLinear(a) ? "peak_force_n" : "peak_torque_nm"];
    const own = value(a);
    if (!own) return [];
    const gap = (b: Actuator) => Math.abs(Math.log((value(b) as number) / own));
    return ACTUATORS.filter((b) => b.category === a.category && b.id !== a.id && value(b) && gearboxOnlyIds.has(b.id) === gearboxOnlyIds.has(a.id))
        .sort((x, y) => gap(x) - gap(y))
        .slice(0, count);
}
