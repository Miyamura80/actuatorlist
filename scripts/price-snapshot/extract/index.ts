import { type Failure, failure, statusCause } from "../failure";
import { type PoliteFetcher, RateLimited } from "../fetch";
import { AddressRefused } from "../public-url";
import { type PinnedOption, readOptions } from "./cubemars";
import { extractJsonLd } from "./jsonld";
import { extractSelector } from "./selector";
import {
    extractShopify,
    isShopifyPage,
    shopifyCurrency,
    shopifyJsUrl,
} from "./shopify";
import type { Extraction } from "./types";
import {
    type WooProduct,
    extractWooCommerce,
    isWooCommercePage,
    wooStoreUrl,
    wooVariationUrl,
} from "./woocommerce";

export type { Extraction, Offer } from "./types";
export type { PinnedOption } from "./cubemars";
export { extractJsonLd, extractSelector, extractShopify, extractWooCommerce };

// Offers from a page's HTML alone (no extra requests), in the order the
// snapshot prefers them: JSON-LD, then the price element. Used for Wayback
// snapshots, where the shop's JSON endpoints were not archived.
export function extractFromHtml(html: string, selector?: string): Extraction | null {
    for (const extract of [
        () => extractJsonLd(html),
        () => extractSelector(html, selector),
    ]) {
        const e = extract();
        if (e.offers.length) return e;
    }
    return null;
}

// Offers, or why there are none: never both and never neither.
export type PageRead =
    | {
          extraction: Extraction;
          // Currency the shop states for the page, for offers that give none.
          pageCurrency: string | null;
          failure?: never;
      }
    | { extraction: null; pageCurrency?: never; failure: Failure };

export const unread = (f: Failure): PageRead => ({ extraction: null, failure: f });

const MAX_VARIATIONS = 12;

async function woo(fetcher: PoliteFetcher, url: string): Promise<Extraction | null> {
    const api = wooStoreUrl(url);
    if (!api) return null;
    const res = await fetcher.get(api, "application/json");
    if (!res.ok) return null;
    const products = (await res.json()) as WooProduct[];
    const listed = products[0]?.variations ?? [];
    const variations: WooProduct[] = [];
    for (const v of listed.slice(0, MAX_VARIATIONS)) {
        const r = await fetcher.get(wooVariationUrl(url, v.id), "application/json");
        if (r.ok) variations.push((await r.json()) as WooProduct);
    }
    const e = extractWooCommerce(variations.length ? variations : products);
    if (!e.offers.length) return null;
    return variations.length < listed.length
        ? {
              ...e,
              incomplete: `read ${variations.length} of ${listed.length} variations`,
          }
        : e;
}

// The shop JSON is optional: any error there (timeout, not JSON, robots
// block on the API path) falls back on the page's HTML. A rate limit or a refused address does not:
// the HTML may price only the default variant, which would pass as the match.
async function optional(
    read: () => Promise<Extraction | null>,
): Promise<Extraction | null> {
    try {
        return await read();
    } catch (e) {
        if (e instanceof RateLimited || e instanceof AddressRefused) throw e;
        return null;
    }
}

async function shopify(
    fetcher: PoliteFetcher,
    url: string,
    html: string,
): Promise<Extraction | null> {
    const api = shopifyJsUrl(url);
    if (!api) return null;
    const res = await fetcher.get(api, "application/json");
    if (!res.ok) return null;
    const e = extractShopify(await res.json(), shopifyCurrency(html));
    return e.offers.length ? e : null;
}

export async function readPage(
    fetcher: PoliteFetcher,
    url: string,
    selector?: string,
    option?: PinnedOption,
): Promise<PageRead> {
    const res = await fetcher.get(url);
    if (res.status === 404 || res.status === 410)
        return unread(failure("dead", `product removed (HTTP ${res.status})`));
    if (!res.ok)
        return unread(failure(statusCause(res.status, "dead"), `HTTP ${res.status}`));
    const html = await res.text();
    const pageCurrency = shopifyCurrency(html);
    if (option) {
        const e = await readOptions(fetcher, url, html, option);
        return "kind" in e ? unread(e) : { extraction: e, pageCurrency };
    }
    if (isShopifyPage(html)) {
        const e = await optional(() => shopify(fetcher, url, html));
        if (e) return { extraction: e, pageCurrency };
    }
    if (isWooCommercePage(html)) {
        const e = await optional(() => woo(fetcher, url));
        if (e) return { extraction: e, pageCurrency };
    }
    const e = extractFromHtml(html, selector);
    return e
        ? { extraction: e, pageCurrency }
        : unread(failure("no-price", "no price found (page changed?)"));
}
