import { makerOf } from "../brands";
import { CATEGORIES, type CategorySlug, getActuator } from "../catalog";
import {
    EPS,
    MIN_YEARS,
    PRICES_NOW,
    type PriceChange,
    STALE_YEARS,
    changeOver,
    changeSinceFirst,
    comparable,
    spanOf,
} from "./changes";
import { quantile } from "./distribution";
import { actuatorsWithHistory, historyFor, latestPoint, yearFraction } from "./history";
import type { PricePoint } from "./types";

// What /prices and its markdown twin show: every priced actuator with its
// comparable price changes, one line per actuator type, and the verdict.

export interface ModelRow {
    id: string;
    name: string;
    category: CategorySlug;
    now: PricePoint;
    // Comparable readings only; what a sparkline may join.
    line: PricePoint[];
    // Change over the past year, and since the first comparable price.
    year: PriceChange | null;
    all: PriceChange | null;
}

export interface IndexPoint {
    // Fractional year.
    t: number;
    // What bought the type for $100 at the start costs this now.
    v: number;
}

export interface TypeRow {
    category: CategorySlug;
    // Cheapest first.
    rows: ModelRow[];
    median: number;
    index: IndexPoint[];
    // Actuators behind the line, and those whose price moved while it runs.
    compared: string[];
    moved: string[];
    // Last index value / 100 - 1; null without a line or when a single
    // actuator moved, which says nothing about its type.
    change: number | null;
}

// Actuators with a year or more of comparable prices, by what the price did.
export interface Verdict {
    known: number;
    up: string[];
    down: string[];
    same: string[];
}

export const makersOf = (ids: readonly string[]): string[] => [
    ...new Set(ids.map((id) => makerOf(getActuator(id)?.brand ?? ""))),
];

const longEnough = (read: readonly PricePoint[]) =>
    read.length > 1 && spanOf(read) >= MIN_YEARS - EPS;

interface Step {
    t: number;
    v: number;
}

// Price in force at t, between the first and last reading (the last holds for
// STALE_YEARS).
function priceAt(steps: readonly Step[], t: number): number | null {
    const last = steps.at(-1);
    if (!last || t > last.t + STALE_YEARS) return null;
    return steps.filter((p) => p.t <= t + EPS).at(-1)?.v ?? null;
}

// One line per type: each month's move is the average move of the actuators
// priced in both months, so new or dropped products never move the line. It
// runs only while two actuators are priced, and needs a year of that, so one
// product or a few weeks of prices never read as a trend.
export function typeIndex(
    series: readonly (readonly PricePoint[])[],
    now = PRICES_NOW,
): IndexPoint[] {
    const all = series
        .filter(longEnough)
        .map((ps) =>
            ps.map((p): Step => ({ t: yearFraction(p.date), v: p.originalPrice })),
        );
    const first = Math.min(now, ...all.map((ps) => ps[0]?.t ?? now));
    let out: IndexPoint[] = [];
    for (let m = Math.floor((now - first) * 12); m >= 0; m--) {
        const t = now - m / 12;
        const moves = all.flatMap((ps) => {
            const a = priceAt(ps, t - 1 / 12);
            const b = priceAt(ps, t);
            return a !== null && b !== null ? [Math.log(b / a)] : [];
        });
        if (moves.length < 2) {
            // Fewer than two priced: start again from here.
            out = [];
            continue;
        }
        if (!out.length) out.push({ t: t - 1 / 12, v: 100 });
        const mean = moves.reduce((s, x) => s + x, 0) / moves.length;
        out.push({ t, v: (out.at(-1)?.v ?? 100) * Math.exp(mean) });
    }
    const span = (out.at(-1)?.t ?? 0) - (out[0]?.t ?? 0);
    return span >= MIN_YEARS - EPS ? out : [];
}

export function verdictOf(rows: readonly ModelRow[]): Verdict {
    const known = rows.flatMap((r) => (r.all ? [{ id: r.id, by: r.all.change }] : []));
    const ids = (f: (by: number) => boolean) =>
        known.filter((k) => f(k.by)).map((k) => k.id);
    return {
        known: known.length,
        up: ids((by) => by > 0),
        down: ids((by) => by < 0),
        same: ids((by) => by === 0),
    };
}

function modelRow(id: string): ModelRow[] {
    const a = getActuator(id);
    const now = latestPoint(id);
    if (!a || !now) return [];
    const points = historyFor(id);
    const all = changeSinceFirst(points);
    return [
        {
            id,
            name: a.name,
            category: a.category,
            now,
            line: all ? comparable(points) : [],
            year: changeOver(points, 1),
            all,
        },
    ];
}

function typeRow(category: CategorySlug, rows: ModelRow[]): TypeRow {
    const series = rows.map((r) => ({ id: r.id, line: comparable(historyFor(r.id)) }));
    const index = typeIndex(series.map((s) => s.line));
    const start = index[0]?.t ?? Number.POSITIVE_INFINITY;
    const compared = series.filter(
        ({ line }) => longEnough(line) && yearFraction(line.at(-1)?.date ?? "") > start,
    );
    const moved = compared.filter(({ line }) => {
        const during = line.filter((p) => yearFraction(p.date) >= start);
        return new Set(during.map((p) => p.originalPrice)).size > 1;
    });
    return {
        category,
        rows,
        median: quantile(
            rows.map((r) => r.now.priceUsd),
            0.5,
        ),
        index,
        compared: compared.map((s) => s.id),
        moved: moved.map((s) => s.id),
        change: moved.length > 1 ? (index.at(-1)?.v ?? 100) / 100 - 1 : null,
    };
}

export interface PriceBoard {
    // Every actuator with a price today, cheapest first.
    rows: readonly ModelRow[];
    // Types with a line first, then by number of models.
    types: readonly TypeRow[];
    verdict: Verdict;
}

function build(): PriceBoard {
    const rows = actuatorsWithHistory()
        .flatMap(modelRow)
        .sort(
            (a, b) => a.now.priceUsd - b.now.priceUsd || a.name.localeCompare(b.name),
        );
    const types = CATEGORIES.map((c) =>
        typeRow(
            c.slug,
            rows.filter((r) => r.category === c.slug),
        ),
    )
        .filter((t) => t.rows.length > 0)
        .sort(
            (a, b) =>
                Number(b.index.length > 0) - Number(a.index.length > 0) ||
                b.rows.length - a.rows.length,
        );
    return { rows, types, verdict: verdictOf(rows) };
}

let board: PriceBoard | undefined;

// Built on first use: most pages import this folder for one link or sparkline.
export function priceBoard(): PriceBoard {
    board ??= build();
    return board;
}
