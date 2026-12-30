import { PRICE_POINTS, historyFor, isPriced, yearFraction } from "./history";
import { pageOf } from "./page-of";
import type { PricePoint } from "./types";

// When a price has really changed. A change is claimed only between
// comparable readings, so that a new shop, page, version or warehouse never
// shows as a price move:
// 1. dated readings of a product page only (no catalog figures, papers or
//    forum posts);
// 2. same page, currency and torque all the way; a renamed variant only when
//    its price did not move;
// 3. where a shop lists one product at several prices and the reading does
//    not say which it took, a new price starts a new series, and so does a
//    reading of another option, whatever the price before it;
// 4. both prices were read at least twice, so a one-week sale is not a change;
// 5. the last reading matches the price shown today;
// 6. the readings are far enough apart (a year, or the chosen period).

// Years of prices needed before a change is called one.
export const MIN_YEARS = 1;
export const EPS = 1e-9;
const WAREHOUSE = /warehouse/i;
// How old the "before" reading may be when no later reading confirms it.
export const STALE_YEARS = 0.5;

// Shops that sell one product with several options at different prices, where
// our readings carry no `variant` to say which option was read. Once a shop's
// records name the option, the variants are compared instead and its entry
// here can go.
//
// cubemars.com: the AK motors come with or without a driver board. An archived
// store page of October 2024 lists the AK80-9 at $579.90 with and $479.90
// without; our readings went from the first figure to exactly the second in
// January 2026 (the AK60-6 and AK10-9 fell the same month), so the drop may
// only be the other option. On 2026-12-30 each option was read by itself and
// the headline price was the one without a board (AK80-9: of no option), so
// those readings are marked otherOption. The bot names the option from that day
// on; the entry stays while a comparison would still rest on older readings.
export const OPTION_NOT_RECORDED: Record<string, { why: string; source: string }> = {
    "cubemars.com": {
        // Shown to the reader in place of a change.
        why: "This shop has sold it with and without a driver board at different prices, and our older readings do not say which, so we do not count a change.",
        // The page that shows both prices: a key of src/trends/sources.ts.
        source: "wb-ak80-9-2024",
    },
};

// Today, for the page: the day of the newest price.
export const PRICES_NOW = Math.max(...PRICE_POINTS.map((p) => yearFraction(p.date)));

const listingPage = (url: string) => pageOf(url).replace(/\/$/, "").toLowerCase();
export const shopOf = (url: string): string => listingPage(url).split("/")[0] ?? "";

// Shops with more than one price per product: those above, and those whose
// variant names show a price per warehouse.
const MULTI_PRICE_SHOPS: ReadonlySet<string> = new Set([
    ...Object.keys(OPTION_NOT_RECORDED),
    ...PRICE_POINTS.filter((p) => WAREHOUSE.test(p.variant ?? "")).map((p) =>
        shopOf(p.url),
    ),
]);

const listing = (p: PricePoint) => `${listingPage(p.url)}|${p.currency}|${p.torqueNm}`;

// Whether a price next to a different one may still be another option.
function otherOption(p: PricePoint, next: PricePoint, multi: ReadonlySet<string>) {
    if (p.originalPrice === next.originalPrice) return false;
    const unlabelled = !p.variant && multi.has(shopOf(p.url));
    return unlabelled || (p.variant ?? "") !== (next.variant ?? "");
}

// Readings that can be compared with the newest one, oldest first.
export function comparable(
    points: readonly PricePoint[],
    multiPrice: ReadonlySet<string> = MULTI_PRICE_SHOPS,
): PricePoint[] {
    const read = points.filter((p) => !p.outOfStock && p.method !== "manual");
    const out: PricePoint[] = [];
    for (const p of [...read].reverse()) {
        // The page's price moved between options here, so what the readings
        // before it were for is not known either.
        if (p.otherOption) break;
        const next = out[0];
        if (next && (listing(p) !== listing(next) || otherOption(p, next, multiPrice)))
            break;
        out.unshift(p);
    }
    // A price seen on one day only may be a sale or a misread page.
    return out.filter(
        (p) => out.filter((q) => q.originalPrice === p.originalPrice).length > 1,
    );
}

export interface PriceChange {
    from: PricePoint;
    to: PricePoint;
    // to / from - 1, in the currency of the listing; exactly 0 when unchanged.
    change: number;
}

const changeOf = (from: PricePoint, to: PricePoint): PriceChange => ({
    from,
    to,
    change: to.originalPrice / from.originalPrice - 1,
});

// Comparable readings, when the last of them is recent and is the price shown
// today; otherwise nothing is known about the price now.
function current(points: readonly PricePoint[], now: number): PricePoint[] {
    const read = comparable(points);
    const end = read.at(-1);
    const shown = points.filter(isPriced).at(-1);
    if (!end || !shown || now - yearFraction(end.date) > STALE_YEARS) return [];
    return Math.abs(end.priceUsd / shown.priceUsd - 1) < 0.01 ? read : [];
}

// Change since `years` before today; null when no comparable price is known
// for then.
export function changeOver(
    points: readonly PricePoint[],
    years: number,
    now = PRICES_NOW,
): PriceChange | null {
    const read = current(points, now);
    const to = read.at(-1);
    const start = now - years;
    const before = read.filter((p) => yearFraction(p.date) <= start + EPS).at(-1);
    if (!to || !before) return null;
    const next = read[read.indexOf(before) + 1];
    // The price then is known: read within months, or the same on both sides.
    const known =
        start - yearFraction(before.date) <= STALE_YEARS ||
        next?.originalPrice === before.originalPrice;
    return known ? changeOf(before, to) : null;
}

// Years between the first and last of some readings, oldest first.
export const spanOf = (read: readonly PricePoint[]): number =>
    yearFraction(read.at(-1)?.date ?? "0") - yearFraction(read[0]?.date ?? "0");

// Change since the first comparable reading, a year or more ago.
export function changeSinceFirst(
    points: readonly PricePoint[],
    now = PRICES_NOW,
): PriceChange | null {
    const read = current(points, now);
    const from = read[0];
    const to = read.at(-1);
    return from && to && spanOf(read) >= MIN_YEARS - EPS ? changeOf(from, to) : null;
}

// Why an actuator has no price change to show.
export function whyNoChange(id: string): string {
    const all = historyFor(id);
    const shop = OPTION_NOT_RECORDED[shopOf(all.at(-1)?.url ?? "")];
    if (shop && all.some((p) => p.otherOption)) return shop.why;
    const points = all.filter(isPriced);
    if (points.length < 2) return "Only one dated price so far.";
    if (spanOf(points) < MIN_YEARS - EPS) return "Less than a year of prices so far.";
    return (
        shop?.why ??
        "Older prices may be for another shop, version or option, so we do not count a change."
    );
}
