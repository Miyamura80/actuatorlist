import { type CategorySlug, getActuator } from "../../../../../src/catalog";
import { makerOf } from "../../../../../src/brands";
import {
    CLASS_ORDER,
    MIN_FIT_YEARS,
    PRICE_POINTS,
    type PricePoint,
    actuatorsWithHistory,
    historyFor,
    isPriced,
    latestPoint,
    yearFraction,
} from "../../../../../src/prices";

// The numbers behind the /prices variations. A price change is claimed only
// between comparable readings, so that a new shop, page, version or warehouse
// never shows as a price move:
// 1. dated readings of a product page only (no catalog figures, papers or forum posts);
// 2. same page, currency and torque all the way; a renamed variant only when its price did not move;
// 3. where a shop lists one product at several prices (per warehouse, with or without
//    a driver board) and the reading does not say which, a new price starts a new series;
// 4. both prices were read at least twice, so a one-week sale is not a change;
// 5. the last reading matches the price shown today;
// 6. the readings are far enough apart (a year, or the chosen period).

const EPS = 1e-9;
const WAREHOUSE = /warehouse/i;
// How old the "before" reading may be when no later reading confirms it.
const STALE_YEARS = 0.5;

// Today, for this page: the day of the newest price.
export const NOW = Math.max(...PRICE_POINTS.map((p) => yearFraction(p.date)));

// "shop.com/page" of a live or archived address, whatever its case.
export function pageOf(url: string): string {
    const live = url.replace(/^https?:\/\/web\.archive\.org\/web\/[^/]+\//, "");
    try {
        const u = new URL(live);
        return `${u.host.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`.toLowerCase();
    } catch {
        return live.toLowerCase();
    }
}

export const shopOf = (url: string): string => pageOf(url).split("/")[0] ?? "";

// Shops that list one product at several prices at once. The warehouse ones show
// in the variant names; cubemars.com sells the AK motors with or without a driver
// board (/trends source wb-ak80-9-2024: $579.90 or $479.90) and our readings do
// not say which, so the "drop" of January 2026 may only be the other option.
const MULTI_PRICE_SHOPS = new Set([
    "cubemars.com",
    ...PRICE_POINTS.filter((p) => WAREHOUSE.test(p.variant ?? "")).map((p) => shopOf(p.url)),
]);

const listing = (p: PricePoint) => `${pageOf(p.url)}|${p.currency}|${p.torqueNm}`;

// Readings that can be compared with the newest one, oldest first.
export function comparable(points: readonly PricePoint[], multiPrice: ReadonlySet<string> = MULTI_PRICE_SHOPS): PricePoint[] {
    const read = points.filter((p) => isPriced(p) && p.method !== "manual");
    const out: PricePoint[] = [];
    for (const p of [...read].reverse()) {
        const next = out[0];
        if (next && listing(p) !== listing(next)) break;
        if (next && p.originalPrice !== next.originalPrice) {
            const unlabelled = !p.variant && multiPrice.has(shopOf(p.url));
            if (unlabelled || (p.variant ?? "") !== (next.variant ?? "")) break;
        }
        out.unshift(p);
    }
    // A price seen on one day only may be a sale or a misread page.
    return out.filter((p) => out.filter((q) => q.originalPrice === p.originalPrice).length > 1);
}

export interface Change {
    from: PricePoint;
    to: PricePoint;
    // to / from - 1, in the currency of the listing; exactly 0 when unchanged.
    change: number;
}

const changeOf = (from: PricePoint, to: PricePoint): Change => ({ from, to, change: to.originalPrice / from.originalPrice - 1 });

// Comparable readings, when the last of them is the price shown today.
function current(points: readonly PricePoint[]): PricePoint[] {
    const read = comparable(points);
    const end = read.at(-1);
    const shown = points.filter(isPriced).at(-1);
    return end && shown && Math.abs(end.priceUsd / shown.priceUsd - 1) < 0.01 ? read : [];
}

// Change since `years` before today; null when no comparable price is known for then.
export function changeOver(points: readonly PricePoint[], years: number, now = NOW): Change | null {
    const read = current(points);
    const to = read.at(-1);
    const start = now - years;
    const before = read.filter((p) => yearFraction(p.date) <= start + EPS).at(-1);
    // The last reading must be recent, or nothing is known since `start`.
    if (!to || !before || now - yearFraction(to.date) > STALE_YEARS) return null;
    const next = read[read.indexOf(before) + 1];
    // The price then is known: read within months, or the same on both sides.
    const known = start - yearFraction(before.date) <= STALE_YEARS || next?.originalPrice === before.originalPrice;
    return known ? changeOf(before, to) : null;
}

// Change since the first comparable reading, a year or more ago.
export function changeSinceFirst(points: readonly PricePoint[], now = NOW): Change | null {
    const read = current(points);
    const from = read[0];
    const to = read.at(-1);
    if (!from || !to || now - yearFraction(to.date) > STALE_YEARS || yearFraction(to.date) - yearFraction(from.date) < MIN_FIT_YEARS - EPS) return null;
    return changeOf(from, to);
}

export interface Row {
    id: string;
    name: string;
    category: CategorySlug;
    now: PricePoint;
    torqueNm: number | null;
    // Comparable readings only; what a sparkline may join.
    line: PricePoint[];
    year: Change | null;
    all: Change | null;
}

// Every actuator with a price today, cheapest first.
export const ROWS: readonly Row[] = actuatorsWithHistory()
    .flatMap((id): Row[] => {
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
                torqueNm: now.torqueNm,
                line: all ? comparable(points) : [],
                year: changeOver(points, 1),
                all,
            },
        ];
    })
    .sort((a, b) => a.now.priceUsd - b.now.priceUsd || a.name.localeCompare(b.name));

export const median = (xs: readonly number[]): number => {
    const s = [...xs].sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
};

export interface IndexPoint {
    // Fractional year.
    t: number;
    // What bought the type for $100 at the start costs this now.
    v: number;
}

// One line per type: each month's move is the average move of the actuators
// priced in both months, so new or dropped products never move the line. It
// runs only while two actuators are priced, and needs a year of that.
export function typeIndex(series: readonly (readonly PricePoint[])[], now = NOW): IndexPoint[] {
    const steps = series
        .map((ps) => ps.map((p) => ({ t: yearFraction(p.date), v: p.originalPrice })))
        .filter((ps) => ps.length > 1 && (ps.at(-1)?.t ?? 0) - (ps[0]?.t ?? 0) >= MIN_FIT_YEARS - EPS);
    // Price in force at t, between the first and last reading (the last holds for STALE_YEARS).
    const at = (ps: { t: number; v: number }[], t: number): number | null => {
        const last = ps.at(-1);
        if (!last || t > last.t + STALE_YEARS) return null;
        return ps.filter((p) => p.t <= t + EPS).at(-1)?.v ?? null;
    };
    const first = Math.min(...steps.map((ps) => ps[0]?.t ?? now), now);
    const months = Math.floor((now - first) * 12);
    let out: IndexPoint[] = [];
    for (let m = months; m >= 0; m--) {
        const t = now - m / 12;
        const moves = steps.flatMap((ps) => {
            const a = at(ps, t - 1 / 12);
            const b = at(ps, t);
            return a !== null && b !== null ? [Math.log(b / a)] : [];
        });
        if (moves.length < 2) {
            // Fewer than two priced: start again from here.
            out = [];
            continue;
        }
        const prev = out.at(-1);
        if (!prev) out.push({ t: t - 1 / 12, v: 100 });
        out.push({ t, v: (prev?.v ?? 100) * Math.exp(moves.reduce((s, x) => s + x, 0) / moves.length) });
    }
    const span = (out.at(-1)?.t ?? 0) - (out[0]?.t ?? 0);
    return span >= MIN_FIT_YEARS - EPS ? out : [];
}

export interface TypeRow {
    category: CategorySlug;
    rows: Row[];
    median: number;
    index: IndexPoint[];
    // Actuators behind the line, and their makers.
    compared: string[];
    // Those whose price moved while the line runs, and their makers.
    moved: string[];
    makers: string[];
    // Last index value / 100 - 1; null without a line or when a single
    // actuator moved, which says nothing about its type.
    change: number | null;
}

export const makersOf = (ids: readonly string[]): string[] => [...new Set(ids.map((id) => makerOf(getActuator(id)?.brand ?? "")))];

export const TYPES: readonly TypeRow[] = CLASS_ORDER.map((category): TypeRow => {
    const rows = ROWS.filter((r) => r.category === category);
    const series = rows.map((r) => ({ id: r.id, line: comparable(historyFor(r.id)) }));
    const index = typeIndex(series.map((s) => s.line));
    const start = index[0]?.t ?? NOW;
    const compared = series.filter(
        ({ line }) =>
            line.length > 1 &&
            yearFraction(line.at(-1)?.date ?? "") - yearFraction(line[0]?.date ?? "") >= MIN_FIT_YEARS - EPS &&
            yearFraction(line.at(-1)?.date ?? "") > start,
    );
    const moved = compared.filter(({ line }) => new Set(line.filter((p) => yearFraction(p.date) >= start).map((p) => p.originalPrice)).size > 1);
    return {
        category,
        rows,
        median: median(rows.map((r) => r.now.priceUsd)),
        index,
        compared: index.length ? compared.map((s) => s.id) : [],
        moved: index.length ? moved.map((s) => s.id) : [],
        makers: index.length ? makersOf(moved.map((s) => s.id)) : [],
        change: index.length && moved.length > 1 ? (index.at(-1)?.v ?? 100) / 100 - 1 : null,
    };
})
    .filter((t) => t.rows.length > 0)
    .sort((a, b) => (b.index.length > 0 ? 1 : 0) - (a.index.length > 0 ? 1 : 0) || b.rows.length - a.rows.length);

// The verdict over every actuator with a year or more of comparable prices.
export const VERDICT = (() => {
    const known = ROWS.flatMap((r) => (r.all ? [{ id: r.id, change: r.all.change }] : []));
    const pick = (f: (c: number) => boolean) => known.filter((k) => f(k.change)).map((k) => k.id);
    return { known: known.length, up: pick((c) => c > 0), down: pick((c) => c < 0), same: pick((c) => c === 0) };
})();

export interface Movers {
    down: { row: Row; move: Change }[];
    up: { row: Row; move: Change }[];
    same: Row[];
    // No comparable price that far back.
    unknown: Row[];
}

// Every actuator, sorted into what its price did over the period.
export function movers(years: number | "all"): Movers {
    const out: Movers = { down: [], up: [], same: [], unknown: [] };
    for (const row of ROWS) {
        const move = years === "all" ? row.all : changeOver(historyFor(row.id), years);
        if (!move) out.unknown.push(row);
        else if (move.change === 0) out.same.push(row);
        else (move.change < 0 ? out.down : out.up).push({ row, move });
    }
    out.down.sort((a, b) => a.move.change - b.move.change);
    out.up.sort((a, b) => b.move.change - a.move.change);
    return out;
}

// Why an actuator has no price change to show.
export function whyNoChange(id: string): string {
    const points = historyFor(id).filter(isPriced);
    if (points.length < 2) return "Only one dated price so far.";
    if (yearFraction(points.at(-1)?.date ?? "") - yearFraction(points[0]?.date ?? "") < MIN_FIT_YEARS - EPS) return "Less than a year of prices so far.";
    return "Older prices may be for another shop, version or option, so we do not count a change.";
}
