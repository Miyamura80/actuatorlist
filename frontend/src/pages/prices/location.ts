import { PRICES_PATH } from "../../../../src/paths";
import { useMemo } from "react";
import { CATEGORIES, type CategorySlug, getActuator } from "../../../../src/catalog";
import { navigate, useLocationKey } from "../../lib/router";

// What /prices shows lives in its address: ?type=smart-servo is one type's
// list, ?actuator=<id> the history panel over whatever is behind it. ?view= is
// the old page's: its two charts are now folded rows.

export interface PricesLocation {
    type: CategorySlug | null;
    actuator: string | null;
    fold: "compare" | "metals" | null;
}

const slugOf = (c: CategorySlug) => c.replaceAll("_", "-");

export function readLocation(search: string): PricesLocation {
    const q = new URLSearchParams(search);
    const type = q.get("type")?.replaceAll("_", "-");
    const id = q.get("actuator");
    const view = q.get("view");
    return {
        type: CATEGORIES.find((c) => slugOf(c.slug) === type)?.slug ?? null,
        actuator: id && getActuator(id) ? id : null,
        fold: view === "compare" || view === "metals" ? view : null,
    };
}

// Unrelated parameters (tracking and the like) are kept.
export function pricesHref(type: CategorySlug | null, actuator: string | null = null): string {
    const q = new URLSearchParams(window.location.search);
    for (const key of ["type", "actuator", "view"]) q.delete(key);
    if (type) q.set("type", slugOf(type));
    if (actuator) q.set("actuator", actuator);
    const s = q.toString();
    return `${PRICES_PATH}${s ? `?${s}` : ""}`;
}

export function usePricesLocation(): PricesLocation {
    const key = useLocationKey();
    // No address yet while the build draws the page.
    return useMemo(() => readLocation(key ? new URL(key).search : ""), [key]);
}

// One step deeper: the entry is marked, so stepping out can go back to it.
export function stepIn(href: string, keepScroll = false): void {
    navigate(href, { keepScroll });
    window.history.replaceState({ fromPrices: true }, "");
}

// Back to the view this one was opened from; on a direct visit, to `href`.
export function stepOut(href: string): void {
    if ((window.history.state as { fromPrices?: boolean } | null)?.fromPrices) window.history.back();
    else navigate(href, { replace: true, keepScroll: true });
}
