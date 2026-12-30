import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import {
    FxCache,
    beforeToday,
    recordCapture,
    skipReason,
} from "../../scripts/price-snapshot/archived";
import {
    CrawlReader,
    CrawlStop,
    type RangeReader,
    htmlOf,
    indexKey,
    lookup,
    runCrawlBackfill,
} from "../../scripts/price-snapshot/commoncrawl";
import { fxFromUsdRates } from "../../scripts/price-snapshot/currency";
import { extractFromCapture } from "../../scripts/price-snapshot/extract/capture";
import { optionGroups } from "../../scripts/price-snapshot/extract/options";
import { PoliteFetcher } from "../../scripts/price-snapshot/fetch";
import type { RunReport } from "../../scripts/price-snapshot/report";
import { renderReport } from "../../scripts/price-snapshot/report";
import {
    NO_PRICE_PAGES,
    OVERRIDES,
    type Target,
    targets,
} from "../../scripts/price-snapshot/targets";
import { cdxUrl, runBackfill, sampled } from "../../scripts/price-snapshot/wayback";
import { pricesLicenceErrors } from "../../src/prices/licence";
import { crawlCitation, pageOf } from "../../src/prices/page-of";

// The archive back-fills. Every page, price and index line below is made up;
// only the markup follows what the shops use. No test touches the network.

const FX = new FxCache(async () => fxFromUsdRates({ EUR: 0.8, GBP: 0.75 }));

const ld = (price: string) =>
    `<script type="application/ld+json">{"@type":"Product","name":"Motor","offers":{"@type":"Offer","priceCurrency":"USD","price":"${price}"}}</script>`;

const choice = (name: string, options: [string, string][]) =>
    `<li><div class="dt">${name}：</div><div class="catt">${options
        .map(
            ([label, cls], i) =>
                `<a id="xuan_a_${i}" class="${cls}"><div class="value-label">${label}</div><input type="radio" id="spec_value_${i}"></a>`,
        )
        .join("")}</div></li>`;
const ecshop = (title: string, price: string, ...groups: string[]) =>
    `<html><head><title>${title}</title>${ld(price)}</head><body><h1>${title}</h1><ul id="choose">${groups.join("")}</ul></body></html>`;

describe("variants in archived pages", () => {
    test("Shopify: the analytics block, prices in cents, currency beside it", () => {
        const meta = {
            product: {
                variants: [
                    {
                        price: 1100,
                        name: "Motor - With driver",
                        public_title: "With driver",
                    },
                    {
                        price: 900,
                        name: "Motor - No driver",
                        public_title: "No driver",
                    },
                ],
            },
        };
        const html = `${ld("9.00")}<script>\nvar meta = ${JSON.stringify(meta)};\nShopifyAnalytics.meta.currency = 'USD';\n</script>`;
        expect(extractFromCapture(html)?.offers).toEqual([
            { price: 11, currency: "USD", title: "Motor With driver" },
            { price: 9, currency: "USD", title: "Motor No driver" },
        ]);
    });

    test("Shopify: the product JSON of older themes, with stock", () => {
        const product = {
            title: "Motor",
            variants: [
                { title: "A", price: 1100, available: true },
                { title: "B", price: 900, available: false },
            ],
        };
        const html = `<script>Shopify.currency = {"active":"EUR"};</script><script type="application/json" id="ProductJson-product-template">${JSON.stringify(product)}</script>`;
        const offers = extractFromCapture(html)?.offers;
        expect(offers?.map((o) => [o.title, o.price, o.currency, o.inStock])).toEqual([
            ["Motor A", 11, "EUR", true],
            ["Motor B", 9, "EUR", false],
        ]);
    });

    test("WooCommerce: every variation; a bare range is held for review", () => {
        const form = (v: string) =>
            `<div class="product"><p class="price"><span class="amount">£9.00</span> – <span class="amount">£11.00</span></p><form class="variations_form" data-product_variations="${v}"></form></div>`;
        const rows = [
            {
                display_price: 9,
                attributes: { attribute_case: "none" },
                is_in_stock: true,
            },
            { display_price: 11, attributes: { attribute_case: "alu" } },
        ];
        const encoded = JSON.stringify(rows).replaceAll('"', "&quot;");
        expect(extractFromCapture(form(encoded))?.offers).toEqual([
            {
                price: 9,
                currency: "GBP",
                currencyHint: "GBP",
                title: "none",
                inStock: true,
            },
            { price: 11, currency: "GBP", currencyHint: "GBP", title: "alu" },
        ]);
        expect(extractFromCapture(form("false"))?.incomplete).toBeTruthy();
    });

    test("Magento 2 and 1: the final price, not the old one beside it", () => {
        const m2 = `<span data-price-type="oldPrice" data-price-amount="12"><span class="price">€12.00</span></span><span data-price-type="finalPrice" data-price-amount="9.5"><span class="price">€9.50</span></span>`;
        const m1 = `<div class="product-shop"><p class="old-price"><span class="price">€12.00</span></p><p class="special-price"><span class="price">€9.50</span></p></div>`;
        for (const html of [m2, m1])
            expect(extractFromCapture(html)?.offers[0]).toMatchObject({
                price: 9.5,
                currency: "EUR",
            });
    });

    test("CubeMars: a chosen or only option is recorded, an open one is held", () => {
        const open = ecshop(
            "M",
            "9",
            choice("Driver Board", [
                ["NO", ""],
                ["CAN", "wuxiao"],
            ]),
        );
        expect(extractFromCapture(open)?.incomplete).toContain("Driver Board: NO, CAN");
        const picked = ecshop(
            "M",
            "9",
            choice("Driver Board", [
                ["NO", ""],
                ["CAN", "cattsel"],
            ]),
        );
        const only = ecshop("M", "9", choice("Driver Board", [["CAN", ""]]));
        for (const html of [picked, only])
            expect(extractFromCapture(html)?.offers[0]?.title).toBe(
                "Driver Board: CAN",
            );
        const checked = open.replace('id="spec_value_1"', 'id="spec_value_1" checked');
        expect(optionGroups(checked)[0]?.options[1]?.selected).toBe(true);
    });
});

const target = (over: Partial<Target> = {}): Target => ({
    ...(targets(["cubemars-ri60-kv120"])[0] as Target),
    ...over,
});
const emptyReport = (): RunReport => ({
    title: "t",
    date: "2026-12-30",
    added: [],
    review: [],
    failures: [],
    skipped: [],
});

describe("which pages and captures count", () => {
    test("shops that refuse us and pages without a price are not looked up", () => {
        const reason = (id: string) => skipReason(targets([id])[0] as Target);
        for (const id of [
            "myactuator-rmd-x8-pro-v2",
            "steadywin-gim8108-8",
            "trampa-vesc-6-mkvi",
            "damiao-dm-j8009-2ec",
        ])
            expect(reason(id)).toContain("owner");
        expect(reason("nabtesco-rv-42n")).toBe(
            NO_PRICE_PAGES["https://www.nabtesco.de/en/product/rv-42n"] as string,
        );
        expect(reason("cubemars-ri60-kv120")).toBeNull();
    });

    test("every older address says which product its page has to name", () => {
        for (const [id, o] of Object.entries(OVERRIDES))
            if (o.oldUrls)
                expect({ id, name: o.oldName }).toEqual({
                    id,
                    name: expect.any(String),
                });
    });

    test("an older address counts only before today's page was first read", () => {
        const c = (date: string, old: boolean) => ({ date, old });
        const t = target({ actuatorId: "nobody" });
        expect(
            beforeToday(t, [
                c("2023-01-01", true),
                c("2024-01-01", false),
                c("2025-01-01", true),
            ]),
        ).toEqual([c("2023-01-01", true), c("2024-01-01", false)]);
        // With readings of today's page on file, those set the limit.
        expect(beforeToday(target(), [c("2026-12-29", true)])).toEqual([]);
    });

    test("an older page of another version goes to review", async () => {
        const read = async (title: string) => {
            const report = emptyReport();
            const page = "https://www.cubemars.com/goods-857-X.html";
            await recordCapture(
                target(),
                {
                    date: "2023-12-01",
                    page,
                    cite: crawlCitation("CC-MAIN-2023-50", page),
                    old: true,
                },
                { html: ecshop(title, "98.90") },
                "commoncrawl",
                FX,
                report,
            );
            return [report.added.length, report.review.length];
        };
        expect(await read("RI60 KV120 Frameless")).toEqual([1, 0]);
        expect(await read("RI60 KV1200")).toEqual([0, 1]);
    });
});

describe("Wayback run", () => {
    const CDX = "https://web.archive.org/cdx/search/cdx";
    const run = async (answer: (url: string) => Response, args: string[] = []) => {
        const asked: string[] = [];
        const waits: number[] = [];
        const fetcher = new PoliteFetcher({
            delayMs: 0,
            refusal: /abusive/,
            resolve: async () => ["93.184.216.34"],
            sleep: async (ms) => {
                waits.push(ms);
            },
            fetchImpl: async (url) => {
                asked.push(url);
                return url.endsWith("robots.txt") ? new Response("") : answer(url);
            },
        });
        const report = await runBackfill(
            [...args, "--only=cubemars-ri60-kv120,odrive-s1", "--dry-run"],
            fetcher,
            FX,
        );
        return { report, asked: asked.filter((u) => !u.endsWith("robots.txt")), waits };
    };

    test("a 429 without Retry-After, or the abuse page, ends the run at once", async () => {
        const wait = { headers: { "retry-after": "5" } };
        for (const refuse of [
            () => new Response("", { status: 429 }),
            () =>
                new Response("suspected abusive bot traffic", { status: 429, ...wait }),
            () => new Response("suspected abusive bot traffic", { status: 403 }),
        ]) {
            const { report, asked, waits } = await run(refuse);
            expect(asked).toHaveLength(1);
            expect(waits).toEqual([]);
            expect(report.stopped?.notRead).toEqual([
                "cubemars-ri60-kv120",
                "odrive-s1",
            ]);
            const md = renderReport(report);
            expect(md).toContain("Stopped early");
            expect(md).toContain("refused this run");
        }
    });

    test("a 429 with Retry-After waits, then goes on", async () => {
        let first = true;
        const { report, waits } = await run(() => {
            if (!first) return new Response("[]");
            first = false;
            return new Response("", { status: 429, headers: { "retry-after": "5" } });
        });
        expect(waits).toEqual([5000]);
        expect(report.stopped).toBeUndefined();
    });

    test("three requests without an answer, or the request cap, end the run", async () => {
        const silent = await run(() => {
            throw new Error("connection reset");
        }, ["--only=odrive-s1,odrive-pro,mjbots-moteus-c1,mjbots-moteus-r4-11"]);
        expect(silent.asked).toHaveLength(3);
        expect(silent.report.stopped?.reason).toContain("3 requests in a row");
        const capped = await run(() => new Response("[]"), ["--max-requests=2"]);
        expect(capped.asked).toHaveLength(1);
        expect(capped.report.stopped?.reason).toContain("cap of 2");
        await expect(run(() => new Response("[]"), ["--every=0"])).rejects.toThrow(
            "--every",
        );
    });

    test("captures are thinned per span, leaving out spans already read", () => {
        const rows = ["20240115", "20240210", "20240501", "20241101"].map((d) => ({
            timestamp: `${d}000000`,
            original: "https://x.example/p",
        }));
        const months = (have: string[]) =>
            sampled(rows, 3, have).map((r) => r.timestamp.slice(0, 6));
        expect(months([])).toEqual(["202401", "202405", "202411"]);
        expect(months(["20240620"])).toEqual(["202401", "202411"]);
    });

    test("a trailing * asks for every address with that beginning", () => {
        const q = new URL(cdxUrl("https://www.cubemars.com/goods-857-*", "2018"));
        expect(`${q.origin}${q.pathname}`).toBe(CDX);
        expect(q.searchParams.get("url")).toBe("www.cubemars.com/goods-857-");
        expect(q.searchParams.get("matchType")).toBe("prefix");
    });
});

// A made-up crawl: 200 index blocks of one line each, one page record.
function crawl(url: string, html: string) {
    const enc = new TextEncoder();
    const files = new Map<string, Uint8Array>();
    const base = "cc-index/collections/CC-MAIN-2023-50/indexes";
    const record = Bun.gzipSync(
        enc.encode(`WARC/1.0\r\nA: b\r\n\r\nHTTP/1.1 200 OK\r\nC: d\r\n\r\n${html}`),
    );
    files.set("page.warc.gz", record);
    const line = (key: string, u: string) =>
        `${key} 20231201000000 ${JSON.stringify({ url: u, status: "200", filename: "page.warc.gz", offset: "0", length: String(record.length) })}\n`;
    const keys = Array.from(
        { length: 200 },
        (_, i) => `com,a${String(i).padStart(3, "0")})/`,
    );
    const all = [
        ...keys.map((k) => line(k, "https://a.example/")),
        line(indexKey(url), url),
    ].sort();
    const blocks = all.map((l) => Bun.gzipSync(enc.encode(l)));
    let at = 0;
    const cluster = blocks.map((b, i) => {
        const row = `${all[i]?.split(" ").slice(0, 2).join(" ")}\tcdx-0.gz\t${at}\t${b.length}\t${i}\n`;
        at += b.length;
        return row;
    });
    files.set(`${base}/cluster.idx`, enc.encode(cluster.join("")));
    files.set(`${base}/cdx-0.gz`, new Uint8Array(Buffer.concat(blocks)));
    const reader: RangeReader = {
        range: async (p, from, to) => (files.get(p) as Uint8Array).slice(from, to + 1),
        size: async (p) => (files.get(p) as Uint8Array).length,
    };
    return { reader, record };
}

describe("Common Crawl run", () => {
    const PAGE = "https://www.cubemars.com/goods-857-RI60+KV120.html";
    const html = ecshop("RI60 KV120", "98.90", choice("KV", [["KV120", ""]]));

    test("finds a page in the index and records it with its option and citation", async () => {
        const { reader, record } = crawl(PAGE, html);
        expect(htmlOf(record)).toBe(html);
        const rows = await lookup(
            reader,
            "CC-MAIN-2023-50",
            "com,cubemars)/goods-857-",
        );
        expect(rows.map((r) => r.url)).toEqual([PAGE]);
        const report = await runCrawlBackfill(
            [target()],
            ["CC-MAIN-2023-50"],
            reader,
            FX,
        );
        expect(report.added).toHaveLength(1);
        const point = report.added[0];
        expect(point).toMatchObject({
            date: "2023-12-01",
            originalPrice: 98.9,
            method: "commoncrawl",
            variant: "KV: KV120",
        });
        expect(pageOf(point?.url)).toBe(pageOf(PAGE));
        expect(pricesLicenceErrors("2026-12-30", report.added)).toEqual([]);
        expect(
            pricesLicenceErrors(
                "2026-12-30",
                report.added.map((p) => ({ ...p, url: PAGE })),
            )[0],
        ).toContain("crawl index entry");
    });

    test("index keys follow the crawl's sort order", () => {
        expect(indexKey("https://www.CubeMars.com/goods-857-")).toBe(
            "com,cubemars)/goods-857-",
        );
        expect(indexKey("https://shop.unitree.com/products/go1-motor")).toBe(
            "com,unitree,shop)/products/go1-motor",
        );
    });

    const dirs: string[] = [];
    const reading = async (statuses: number[]) => {
        const cache = await mkdtemp(`${tmpdir()}/crawl-`);
        dirs.push(cache);
        const waits: number[] = [];
        const reader = new CrawlReader({
            cache,
            sleep: async (ms) => {
                waits.push(ms);
            },
            fetchImpl: async () =>
                new Response("ab", {
                    status: statuses.shift() ?? 206,
                    headers: { "content-range": "bytes 0-1/99" },
                }),
        });
        return { reader, waits };
    };
    afterAll(async () => {
        for (const d of dirs) await rm(d, { recursive: true });
    });

    test("nothing is asked for twice", async () => {
        const { reader } = await reading([]);
        expect(await reader.size("f")).toBe(99);
        expect(new TextDecoder().decode(await reader.range("f", 0, 1))).toBe("ab");
        expect(reader.sent).toBe(1);
    });

    test("a refusal waits ten minutes; the third ends the run", async () => {
        const { reader, waits } = await reading([403, 206]);
        await reader.range("f", 0, 1);
        expect(waits[0]).toBe(600_000);
        const { reader: refused } = await reading([403, 429, 503]);
        await expect(refused.range("f", 0, 1)).rejects.toBeInstanceOf(CrawlStop);
        expect(refused.sent).toBe(3);
    });
});
