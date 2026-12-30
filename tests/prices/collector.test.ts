import { describe, expect, test } from "bun:test";
import { fxFromUsdRates } from "../../scripts/price-snapshot/currency";
import { readPage } from "../../scripts/price-snapshot/extract";
import {
    PoliteFetcher,
    RateLimited,
    RobotsUnreachable,
    retryAfterMs,
} from "../../scripts/price-snapshot/fetch";
import { acceptedVariant } from "../../scripts/price-snapshot/history-file";
import { toOutcome } from "../../scripts/price-snapshot/record";
import { causeOf, renderReport } from "../../scripts/price-snapshot/report";
import { runSnapshot } from "../../scripts/price-snapshot/snapshot";
import { NO_PRICE_PAGES, OVERRIDES } from "../../scripts/price-snapshot/targets";
import { pickOffer } from "../../scripts/price-snapshot/variant";
import { ACTUATORS } from "../../src/catalog";
import type { PriceRecord } from "../../src/prices/types";

// How the collector behaves when a site limits it, refuses it, or has nothing
// to collect. No test touches the network.

const SHOP = "https://shop.example.com";
const PAGE = `${SHOP}/products/go1-motor`;
const FX = fxFromUsdRates({ EUR: 0.8 });

const limited = (headers: Record<string, string> = {}) =>
    new Response("", { status: 429, headers });

// Answers each URL from its own queue (the last answer repeats) and records
// the requests and the waits.
function scripted(answers: Record<string, (() => Response)[]>, delayMs = 0) {
    const asked: string[] = [];
    const waits: number[] = [];
    const fetcher = new PoliteFetcher({
        delayMs,
        resolve: async () => ["93.184.216.34"],
        sleep: async (ms) => {
            waits.push(ms);
        },
        fetchImpl: async (url) => {
            asked.push(url);
            const queue = answers[url];
            if (!queue) return new Response("", { status: 404 });
            const next = queue.length > 1 ? queue.shift() : queue[0];
            return (next as () => Response)();
        },
    });
    return { fetcher, asked, waits };
}

const ok = (body = "") => new Response(body, { status: 200 });

describe("HTTP 429", () => {
    test("Retry-After reads seconds and HTTP dates", () => {
        const now = Date.parse("2026-12-28T14:00:00Z");
        expect(retryAfterMs("30", now)).toBe(30_000);
        expect(retryAfterMs("Mon, 28 Dec 2026 14:01:00 GMT", now)).toBe(60_000);
        expect(retryAfterMs("Mon, 28 Dec 2026 13:00:00 GMT", now)).toBe(0);
        expect(retryAfterMs("soon", now)).toBeNull();
        expect(retryAfterMs(null, now)).toBeNull();
    });

    test("waits as long as the site asks, then reads the page", async () => {
        const { fetcher, asked, waits } = scripted({
            [PAGE]: [() => limited({ "retry-after": "42" }), () => ok("page")],
        });
        expect(await (await fetcher.get(PAGE)).text()).toBe("page");
        expect(waits).toEqual([42_000]);
        expect(asked.filter((u) => u === PAGE)).toHaveLength(2);
    });

    test("two retries at most, then the site is left alone", async () => {
        const { fetcher, asked, waits } = scripted({ [PAGE]: [() => limited()] });
        await expect(fetcher.get(PAGE)).rejects.toThrow(
            "HTTP 429 (rate limited after 2 retries, no Retry-After)",
        );
        expect(waits).toEqual([60_000, 120_000]);
        const before = asked.length;
        await expect(fetcher.get(`${SHOP}/products/other`)).rejects.toThrow(
            "not asked again this run",
        );
        await expect(fetcher.get("https://www.shop.example.com/x")).rejects.toThrow(
            "not asked again this run",
        );
        expect(asked).toHaveLength(before);
    });

    test("a Retry-After over five minutes is respected by not asking again", async () => {
        const { fetcher, waits } = scripted({
            [PAGE]: [() => limited({ "retry-after": "3600" })],
        });
        await expect(fetcher.get(PAGE)).rejects.toThrow("Retry-After 3600 s");
        expect(waits).toEqual([]);
    });

    test("a bot challenge sent as a 429 is a refusal and is never retried", async () => {
        const { fetcher, asked, waits } = scripted({
            [PAGE]: [() => limited({ "cf-mitigated": "challenge" })],
        });
        await expect(fetcher.get(PAGE)).rejects.toThrow("HTTP 429 (bot challenge)");
        expect(waits).toEqual([]);
        expect(asked.filter((u) => u === PAGE)).toHaveLength(1);
        expect(causeOf("HTTP 429 (bot challenge)")).toStartWith("Refused");
    });

    test("the waits of one run stay within 30 minutes", async () => {
        const sites = Array.from(
            { length: 12 },
            (_, i) => `https://s${i}.example.com/p`,
        );
        const { fetcher, waits } = scripted(
            Object.fromEntries(
                sites.map((s) => [s, [() => limited({ "retry-after": "300" })]]),
            ),
        );
        for (const s of sites)
            await expect(fetcher.get(s)).rejects.toBeInstanceOf(RateLimited);
        expect(waits.reduce((a, b) => a + b, 0)).toBe(30 * 60_000);
    });

    test("a limited robots.txt is not read as permission", async () => {
        const { fetcher, asked } = scripted({
            [`${SHOP}/robots.txt`]: [() => limited()],
            [PAGE]: [() => ok()],
        });
        await expect(fetcher.get(PAGE)).rejects.toBeInstanceOf(RateLimited);
        expect(asked).not.toContain(PAGE);
    });

    test("a limited product JSON fails the page, not a guess from its HTML", async () => {
        const html = await Bun.file(
            "tests/fixtures/prices/shopify-product.html",
        ).text();
        const { fetcher } = scripted({
            [PAGE]: [() => ok(html)],
            [`${PAGE}.js`]: [() => limited()],
        });
        await expect(readPage(fetcher, PAGE)).rejects.toBeInstanceOf(RateLimited);
    });
});

describe("robots.txt", () => {
    test("a crawl delay also spaces the retries", async () => {
        const { fetcher, waits } = scripted(
            {
                [`${SHOP}/robots.txt`]: [() => ok("User-agent: *\nCrawl-delay: 60\n")],
                [PAGE]: [() => limited({ "retry-after": "1" }), () => ok()],
            },
            5000,
        );
        await fetcher.get(PAGE);
        // Before the page, the Retry-After, then the rest of the crawl delay
        // (the fake sleep does not move the clock).
        expect(waits).toHaveLength(3);
        expect(waits[1]).toBe(1000);
        expect(waits[2]).toBeGreaterThan(110_000);
    });

    test("a redirect is followed and the rules behind it apply", async () => {
        const { fetcher, asked } = scripted({
            [`${SHOP}/robots.txt`]: [
                () =>
                    new Response("", {
                        status: 301,
                        headers: {
                            location: "https://www.shop.example.com/robots.txt",
                        },
                    }),
            ],
            "https://www.shop.example.com/robots.txt": [
                () => ok("User-agent: *\nDisallow: /products/\n"),
            ],
        });
        await expect(fetcher.get(PAGE)).rejects.toThrow("robots.txt disallows");
        expect(asked).not.toContain(PAGE);
    });

    test("an unreadable robots.txt is reported as such, not as a rule", async () => {
        const { fetcher, asked } = scripted({
            [`${SHOP}/robots.txt`]: [() => new Response("", { status: 503 })],
        });
        const error = await fetcher.get(PAGE).catch((e: unknown) => e);
        expect(error).toBeInstanceOf(RobotsUnreachable);
        expect((error as Error).message).toBe(
            "robots.txt could not be read (HTTP 503)",
        );
        expect(asked).not.toContain(PAGE);
        expect(causeOf((error as Error).message)).toBe("Site or network error");
    });

    test("www and the bare domain share one delay", async () => {
        const { fetcher, waits } = scripted(
            {
                [`${SHOP}/a`]: [() => ok()],
                "https://www.shop.example.com/b": [() => ok()],
            },
            5000,
        );
        await fetcher.get(`${SHOP}/a`);
        await fetcher.get("https://www.shop.example.com/b");
        // Four requests (two robots.txt, two pages): three waits between them.
        expect(waits).toHaveLength(3);
    });
});

describe("variant hints", () => {
    const hinted = (id: string, titles: [string, number][]) =>
        pickOffer(
            titles.map(([title, p]) => ({
                price: p,
                priceUsd: p,
                currency: "USD",
                title,
            })),
            { name: "x", referenceUsd: 161, variant: OVERRIDES[id]?.variant },
        );

    test("pin the China warehouse even when another price is closer", () => {
        const pick = hinted("robstride-01", [
            ["RobStride 01 QDD Actuator Module - 17 N.m United States Warehouse", 161],
            ["RobStride 01 QDD Actuator Module - 17 N.m China Warehouse", 130],
        ]);
        expect(pick?.offer.priceUsd).toBe(130);
        expect(pick?.ambiguous).toBe(false);
    });

    test("one motor is not ten", () => {
        const pick = hinted("unitree-go-m8010-6", [
            ["GO-M8010-6 Motor GO-M8010-6 Motor * 10", 3500],
            ["GO-M8010-6 Motor GO-M8010-6 Motor * 1", 369],
        ]);
        expect(pick?.offer.priceUsd).toBe(369);
        expect(pick?.ambiguous).toBe(false);
    });

    // Titles as the shop's product JSON gives them; prices are placeholders,
    // with the wanted one furthest from the reference.
    test("a Feetech servo alone, never another variant or the debug-board bundle", () => {
        const c002 = "FEETECH STS3250 Servo Motor ST-3250-C002 Motor";
        const c001 = "FEETECH STS3250 Servo Motor ST-3250-C001 Motor";
        const others: [string, number][] = [
            [`${c001} (With Bracket)`, 161],
            [`${c001} + URT Debug Board`, 162],
            [`${c002} + URT Debug Board`, 163],
        ];
        const pick = hinted("feetech-sts3250", [
            ...others,
            [`${c002} (Without Bracket)`, 10],
        ]);
        expect(pick?.offer.priceUsd).toBe(10);
        expect(pick?.ambiguous).toBe(false);
        // Without the C002, the page goes to review instead of a neighbour.
        expect(hinted("feetech-sts3250", others)?.ambiguous).toBe(true);
        const sts3215 = "FEETECH STS3215 Servo Motor ST-3215";
        const c018 = hinted("feetech-sts3215", [
            [`${sts3215}-C001(7.4V19KG)`, 161],
            [`${sts3215}-C018(12V30KG)`, 10],
            [`${sts3215}-C044(7.4V)`, 162],
        ]);
        expect(c018?.offer.priceUsd).toBe(10);
        expect(c018?.ambiguous).toBe(false);
    });

    test("items a person rejected have no hint and still go to review", () => {
        for (const id of [
            "robstride-02",
            "feetech-sts3215-c001",
            "damiao-dm-j4310-2ec",
            "damiao-dm-j4340-2ec",
            "leaderdrive-lcs",
            "steadywin-gim6010-8",
            "steadywin-gim8108-8",
            "steadywin-gim8115-36",
        ]) {
            expect(OVERRIDES[id]).toBeUndefined();
            const pick = hinted(id, [
                ["Same product, option A", 161],
                ["Same product, option B", 158],
            ]);
            expect(pick?.ambiguous).toBe(true);
        }
    });
});

// Trimmed to the markup the two shops use; the prices are placeholders.
describe("quantity tables", () => {
    const read = async (id: string, html: string) => {
        const url = `${SHOP}/item`;
        const { fetcher } = scripted({ [url]: [() => ok(html)] });
        return (await readPage(fetcher, url, OVERRIDES[id]?.selector)).extraction
            ?.offers;
    };

    test("maxon: the first row is the single-unit price", async () => {
        const row = (qty: string, price: string) =>
            `<tr><td>${qty}</td><td class="unitPrice">${price}</td></tr>`;
        const offers = await read(
            "maxon-ec-frameless-90-flat-260w",
            `<table><thead><tr><th class="unitPrice">Price per unit</th></tr></thead><tbody>${row("1-4", "€30.50")}${row("5-19", "€20.50")}${row("from 50", "On request")}</tbody></table>`,
        );
        expect(offers).toEqual([{ price: 30.5, currency: "EUR" }]);
    });

    test("TQ: the first row, not the 50-piece price in the metadata", async () => {
        const row = (qty: number, price: string) =>
            `<tr class="product-block-prices-row"><th><meta itemprop="price" content="${price}">To ${qty}</th><td class="product-block-prices-cell"><div>€${price}</div></td></tr>`;
        const html = `<meta property="product:price:amount" content="20.50"><meta property="product:price:currency" content="EUR"><table><tbody class="product-block-prices-body">${row(10, "30.50")}${row(50, "20.50")}</tbody></table>`;
        expect(await read("tq-robodrive-ilm85x26", html)).toEqual([
            { price: 30.5, currency: "EUR" },
        ]);
    });
});

describe("accepted variants", () => {
    const offers = [
        { price: 255, priceUsd: 255, currency: "USD", title: "RobStride 04 China" },
        { price: 289, priceUsd: 289, currency: "USD", title: "RobStride 04 US" },
    ];
    const name = "RobStride 04";
    const point = (over: Partial<PriceRecord>): PriceRecord => ({
        actuatorId: "robstride-04",
        date: "2026-12-07",
        priceUsd: 289,
        currency: "USD",
        originalPrice: 289,
        fxRate: 1,
        url: PAGE,
        method: "jsonld",
        ...over,
    });

    test("without an accepted variant the tie still goes to review", () => {
        expect(pickOffer(offers, { name, referenceUsd: 255 })?.ambiguous).toBe(true);
    });

    test("even a one-cent difference is not settled by a guess", () => {
        const [a, b] = offers.map((o, i) => ({ ...o, priceUsd: 161 + i / 100 }));
        const pick = pickOffer([a, b] as typeof offers, { name, referenceUsd: 161 });
        expect(pick?.ambiguous).toBe(true);
    });

    test("the accepted title wins over the closer price", () => {
        const pick = pickOffer(offers, {
            name,
            referenceUsd: 255,
            accepted: "RobStride 04 US",
        });
        expect(pick?.offer.priceUsd).toBe(289);
        expect(pick?.ambiguous).toBe(false);
    });

    test("an accepted variant that is gone is flagged", () => {
        const pick = pickOffer(offers, {
            name,
            referenceUsd: 255,
            accepted: "RobStride 04 EU",
        });
        expect(pick?.ambiguous).toBe(true);
    });

    test("a single offer with another title goes to review", () => {
        const base = {
            target: {
                actuatorId: "robstride-02",
                name: "RobStride 02",
                url: PAGE,
                catalogUsd: 255,
                override: {},
            },
            pageCurrency: null,
            fx: FX,
            date: "2026-12-28",
            url: PAGE,
            referenceUsd: 255,
            extraction: { method: "jsonld" as const, offers: offers.slice(0, 1) },
        };
        const gone = toOutcome({ ...base, acceptedVariant: "RobStride 04 US" });
        expect(gone.kind).toBe("review");
        const same = toOutcome({ ...base, acceptedVariant: "RobStride 04 China" });
        expect(same.kind === "point" && same.record.variant).toBe("RobStride 04 China");
    });

    test("comes from the newest point of the same page only", () => {
        const file = {
            points: [
                point({ variant: "old", date: "2026-11-30" }),
                point({ variant: "new" }),
                point({
                    variant: "archived",
                    date: "2026-12-20",
                    url: `https://web.archive.org/web/2026/${PAGE}`,
                }),
            ],
        };
        const page = { actuatorId: "robstride-04", url: PAGE };
        expect(acceptedVariant(file, page)).toBe("new");
        expect(acceptedVariant({ points: [] }, page)).toBeUndefined();
    });

    test("the report lists every variant of an unclear page", () => {
        const md = renderReport({
            title: "Weekly price snapshot",
            date: "2026-12-28",
            added: [],
            review: [
                {
                    record: point({}),
                    reason: "2 variants, no clear match",
                    options: offers.map(({ title, priceUsd }) => ({ title, priceUsd })),
                },
            ],
            failures: [],
            skipped: [],
        });
        expect(md).toContain("| robstride-04 | `RobStride 04 China` | $255.00 |");
        expect(md).toContain("| robstride-04 | `RobStride 04 US` | $289.00 |");
    });
});

describe("pages with no price by nature", () => {
    test("are skipped with their reason and never requested", async () => {
        const { fetcher, asked } = scripted({});
        const report = await runSnapshot(
            { only: ["nabtesco-rv-42n"], dryRun: true, report: "unused.md" },
            fetcher,
            FX,
        );
        expect(asked).toEqual([]);
        expect(report.failures).toEqual([]);
        expect(report.skipped).toEqual([
            {
                actuatorId: "nabtesco-rv-42n",
                reason: "manufacturer spec page, no list price",
            },
        ]);
    });

    test("every listed URL is still a catalog product page", () => {
        const urls = new Set(ACTUATORS.map((a) => a.product_url));
        expect(Object.keys(NO_PRICE_PAGES).filter((u) => !urls.has(u))).toEqual([]);
    });

    test("failures are counted by cause", () => {
        const reasons = {
            "HTTP 403": "Refused by the site (do not work around)",
            "robots.txt disallows the page": "Refused by the site (do not work around)",
            "HTTP 429 (rate limited after 2 retries, no Retry-After)":
                "Rate limited (may pass next week)",
            "product removed (HTTP 404)": "Dead link (fix product_url)",
            "no price found (page changed?)": "Page read, no price found",
            "no FX rate for EGP": "Price found, not convertible to USD",
            "HTTP 503": "Site or network error",
        };
        for (const [reason, cause] of Object.entries(reasons))
            expect(causeOf(reason)).toBe(cause);
        const failure = (reason: string) => ({ actuatorId: "a", url: PAGE, reason });
        const md = renderReport({
            title: "t",
            date: "2026-12-28",
            added: [],
            review: [],
            failures: [failure("HTTP 503"), failure("HTTP 403"), failure("HTTP 403")],
            skipped: [],
        });
        expect(md).toContain("| Refused by the site (do not work around) | 2 |");
        expect(md).toContain("| Site or network error | 1 |");
    });
});
