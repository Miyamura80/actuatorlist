import { historyFor, yearFraction } from "../../src/prices/history";
import { pageOf } from "../../src/prices/page-of";
import type { PriceMethod, PriceRecord } from "../../src/prices/types";
import { type FxTable, fetchFx } from "./currency";
import { extractFromCapture } from "./extract/capture";
import { texts } from "./extract/html";
import { shopifyCurrency } from "./extract/shopify";
import { toOutcome } from "./record";
import type { RunReport } from "./report";
import { NO_PRICE_PAGES, type Target, refusedShop } from "./targets";

// What the two archive back-fills (wayback.ts and commoncrawl.ts) share:
// which addresses of an actuator to look up, and one archived page -> one
// dated point, a point held for review, or a failure.

export interface Capture {
    // YYYY-MM-DD the page was captured.
    date: string;
    // The page's own address, and the link a reader can check.
    page: string;
    cite: string;
    // Read from one of the target's oldUrls.
    old: boolean;
}

// Why an actuator has nothing to look up, or null.
export function skipReason(t: Target): string | null {
    if (t.override.skip) return t.override.skip;
    const none = t.override.oldUrls ? null : NO_PRICE_PAGES[t.url];
    return refusedShop(t.url) ?? none ?? null;
}

// Addresses to look up: the page read today, then the older ones.
export function addresses(t: Target): { url: string; old: boolean }[] {
    return [
        ...(NO_PRICE_PAGES[t.url] ? [] : [{ url: t.url, old: false }]),
        ...(t.override.oldUrls ?? []).map((url) => ({ url, old: true })),
    ];
}

// comparable() follows one page back in time and stops at the first reading
// of another. So an older address counts only before the first reading of
// today's page: later ones would cut that page's series short.
export function beforeToday<T extends { date: string; old: boolean }>(
    t: Target,
    captures: readonly T[],
): T[] {
    const first = [
        ...historyFor(t.actuatorId)
            .filter((p) => p.method !== "manual" && pageOf(p.url) === pageOf(t.url))
            .map((p) => p.date),
        ...captures.filter((c) => !c.old).map((c) => c.date),
    ].sort()[0];
    return captures.filter((c) => !c.old || !first || c.date < first);
}

// The priced point nearest a date (curated, snapshot, catalog or read earlier
// in this run): the reference for the review check on an old capture.
export function referenceAt(
    t: Target,
    date: string,
    added: readonly PriceRecord[],
): number | null {
    const at = yearFraction(date);
    const known = [...historyFor(t.actuatorId), ...added]
        .filter((p) => p.actuatorId === t.actuatorId && !p.outOfStock)
        .sort(
            (a, b) =>
                Math.abs(yearFraction(a.date) - at) -
                Math.abs(yearFraction(b.date) - at),
        );
    return known[0]?.priceUsd ?? t.catalogUsd;
}

export class FxCache {
    private readonly days = new Map<string, FxTable>();
    private readonly load: (date: string) => Promise<FxTable>;
    constructor(load: (date: string) => Promise<FxTable> = (d) => fetchFx(d)) {
        this.load = load;
    }
    async on(date: string): Promise<FxTable> {
        const known = this.days.get(date);
        if (known) return known;
        const fx = await this.load(date);
        this.days.set(date, fx);
        return fx;
    }
}

// The variant followed on today's page, to find the same one in an older
// variant list. A capture with a single price names no variant to match.
function followedVariant(t: Target): string | undefined {
    return historyFor(t.actuatorId)
        .filter((p) => p.url === t.url)
        .at(-1)?.variant;
}

export async function recordCapture(
    t: Target,
    c: Capture,
    page: { html: string } | { error: string },
    method: PriceMethod,
    fx: FxCache,
    report: RunReport,
): Promise<void> {
    const html = "html" in page ? page.html : "";
    const extraction = html ? extractFromCapture(html, t.override.selector) : null;
    const several = (extraction?.offers.length ?? 0) > 1;
    const out = toOutcome({
        target: t,
        extraction,
        pageCurrency: html ? shopifyCurrency(html) : null,
        error: "error" in page ? page.error : "no price in the capture",
        fx: await fx.on(c.date),
        date: c.date,
        url: c.cite,
        method,
        referenceUsd: referenceAt(t, c.date, report.added),
        acceptedVariant: several ? followedVariant(t) : undefined,
    });
    const { actuatorId } = t;
    if (out.kind === "failure")
        report.failures.push({ actuatorId, url: c.cite, reason: out.reason });
    else if (out.kind === "review") report.review.push(out);
    else if (c.old && !namesProduct(html, t.override.oldName))
        report.review.push({
            record: out.record,
            reason: `the older page does not name ${t.override.oldName}, so it may be another version`,
        });
    else report.added.push(out.record);
}

const flat = (s: string) => s.replace(/\s+/g, " ").toLowerCase();

function namesProduct(html: string, name?: string): boolean {
    if (!name) return false;
    const said = [...texts(html, "h1"), ...texts(html, "title")].map(flat).join(" | ");
    return new RegExp(
        `(?<![a-z0-9])${flat(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`,
    ).test(said);
}
