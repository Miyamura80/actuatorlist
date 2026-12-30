import { parseAmount, parsePrice } from "../currency";
import { attrs, decodeEntities, texts } from "./html";
import { extractJsonLd } from "./jsonld";
import { type OptionGroup, optionGroups } from "./options";
import { extractSelector } from "./selector";
import { type ShopifyProduct, extractShopify, shopifyCurrency } from "./shopify";
import type { Extraction, Offer } from "./types";

// Offers from an archived page (Wayback Machine or Common Crawl), where the
// shop's own JSON endpoints were not kept. Reads the variant lists that older
// Shopify and WooCommerce pages carry inside their HTML before the single
// headline price, and never takes a price whose option the page does not
// name: such a reading is marked incomplete, so it is held for review.

function parsed(json: string | undefined): unknown {
    try {
        return JSON.parse(json ?? "");
    } catch {
        return null;
    }
}

// Every Shopify storefront states its variants for analytics:
// var meta = {"product":{..,"variants":[{"price":1999,"name":"T - V",..}]},..};
// with prices in cents.
function shopifyMeta(html: string): ShopifyProduct | null {
    const m = /\bvar meta = (\{.*\});?[ \t]*$/m.exec(html)?.[1];
    const product = (
        parsed(m) as {
            product?: {
                variants?: { price: number; name?: string; public_title?: string }[];
            };
        } | null
    )?.product;
    if (!Array.isArray(product?.variants)) return null;
    const variants = product.variants.map((v) => ({
        price: v.price,
        public_title: v.public_title ?? "",
        name: v.name ?? "",
    }));
    const first = variants[0];
    if (!first) return null;
    const tail = first.public_title ? ` - ${first.public_title}` : "";
    const title = first.name.endsWith(tail)
        ? first.name.slice(0, first.name.length - tail.length)
        : first.name;
    return { title, variants };
}

// Themes up to about 2021: <script type="application/json" id="ProductJson-..">
// holds the whole product, prices in cents, stock included.
function shopifyThemeJson(html: string): ShopifyProduct | null {
    for (const raw of texts(html, 'script[type="application/json"]', true)) {
        const p = parsed(raw) as ShopifyProduct | null;
        if (
            typeof p?.title === "string" &&
            Array.isArray(p.variants) &&
            Number.isInteger(p.variants[0]?.price)
        )
            return p;
    }
    return null;
}

function shopify(html: string): Extraction | null {
    const p = shopifyThemeJson(html) ?? shopifyMeta(html);
    if (!p) return null;
    const e = extractShopify(p, shopifyCurrency(html));
    // One variant: JSON-LD says the same and may add the stock.
    return e.offers.length > 1 ? e : null;
}

// <form class="variations_form" data-product_variations='[{..}]'>; "false"
// when the shop has too many to list, and then only a range is shown.
function woocommerce(html: string): Extraction | null {
    const raw = attrs(html, "form.variations_form", "data-product_variations")[0];
    if (raw === undefined) return null;
    const rows = parsed(decodeEntities(raw));
    if (!Array.isArray(rows))
        return { ...extractSelector(html), incomplete: "variations not in the page" };
    const symbol = texts(html, ".price .amount")[0] ?? "";
    const p = parsePrice(symbol, attrs(html, "html", "lang")[0]);
    const offers: Offer[] = rows.flatMap((v) => {
        const price = Number(v?.display_price);
        if (!(price > 0)) return [];
        return [
            {
                price,
                currency: p?.currency ?? null,
                ...(p?.hint ? { currencyHint: p.hint } : {}),
                title: Object.values(v.attributes ?? {}).join(" / "),
                ...(typeof v.is_in_stock === "boolean"
                    ? { inStock: v.is_in_stock }
                    : {}),
            },
        ];
    });
    return offers.length ? { method: "woocommerce", offers } : null;
}

// Magento 2 states the final price as a number; Magento 1 only as text, with
// a reduced price beside the old one.
function magento(html: string): Extraction | null {
    const amount = attrs(
        html,
        '[data-price-type="finalPrice"][data-price-amount]',
        "data-price-amount",
    )[0];
    const text =
        texts(html, '[data-price-type="finalPrice"] .price')[0] ??
        texts(html, ".product-shop .special-price .price")[0] ??
        texts(html, ".product-shop .regular-price .price")[0];
    const p = parsePrice(text ?? "", attrs(html, "html", "lang")[0]);
    const price = amount ? parseAmount(amount) : (p?.amount ?? null);
    if (!price || !p) return null;
    const hint = p.hint ? { currencyHint: p.hint } : {};
    return {
        method: "selector",
        offers: [{ price, currency: p.currency, ...hint }],
    };
}

const taken = (g: OptionGroup) =>
    g.options.find((o) => o.selected) ?? (g.options.length === 1 ? g.options[0] : null);

// Which options the one headline price is for, or why that is not known.
function withOptions(e: Extraction, html: string): Extraction {
    const groups = optionGroups(html);
    const offer = e.offers[0];
    if (!groups.length || !offer || e.offers.length > 1) return e;
    const open = groups.find((g) => !taken(g));
    if (open)
        return {
            ...e,
            incomplete: `the page does not say which option the price is for (${open.name}: ${open.options.map((o) => o.label).join(", ")})`,
        };
    const title = groups.map((g) => `${g.name}: ${taken(g)?.label}`).join("; ");
    return { ...e, offers: [{ ...offer, title, named: true }] };
}

export function extractFromCapture(html: string, selector?: string): Extraction | null {
    for (const read of [shopify, woocommerce]) {
        const e = read(html);
        if (e?.offers.length) return e;
    }
    const pinned = selector ? extractSelector(html, selector) : null;
    for (const e of [extractJsonLd(html), pinned, magento(html), extractSelector(html)])
        if (e?.offers.length) return withOptions(e, html);
    return null;
}
