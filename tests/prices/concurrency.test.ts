import { describe, expect, test } from "bun:test";
import { siteOf } from "../../scripts/parallel";
import { fxFromUsdRates } from "../../scripts/price-snapshot/currency";
import { PoliteFetcher } from "../../scripts/price-snapshot/fetch";
import { runSnapshot } from "../../scripts/price-snapshot/snapshot";
import { NO_PRICE_PAGES, targets } from "../../scripts/price-snapshot/targets";
import { virtualClock } from "./virtual-clock";

// Reading several shops at once must not change how any one shop is treated.
// The shops are simulated and the clock is virtual; nothing touches the network.

interface Asked {
    url: string;
    site: string;
    start: number;
    end: number;
}

// Shops that answer after `latency` ms; `answer` may override one URL.
function shops(
    latency: (site: string) => number,
    answer: (url: string, nth: number) => Response | undefined = () => undefined,
) {
    const clock = virtualClock();
    const asked: Asked[] = [];
    const fetcher = new PoliteFetcher({
        resolve: async () => ["93.184.216.34"],
        sleep: clock.sleep,
        fetchImpl: async (url) => {
            const entry = { url, site: siteOf(url), start: clock.elapsed(), end: 0 };
            const nth = asked.filter((a) => a.url === url).length;
            asked.push(entry);
            await clock.sleep(latency(entry.site));
            entry.end = clock.elapsed();
            const special = answer(url, nth);
            if (special) return special;
            if (url.endsWith("/robots.txt")) return new Response("", { status: 404 });
            const offer = { "@type": "Offer", price: "100", priceCurrency: "USD" };
            const product = { "@type": "Product", name: "Motor", offers: offer };
            return new Response(
                `<script type="application/ld+json">${JSON.stringify(product)}</script>`,
            );
        },
    });
    return { clock, asked, fetcher };
}

const bySite = (asked: Asked[]) => [...Map.groupBy(asked, (a) => a.site).values()];

function mostAtOnce(asked: Asked[]): number {
    return Math.max(
        ...asked.map(
            (a) => asked.filter((b) => b.start <= a.start && a.start < b.end).length,
        ),
    );
}

const FX = fxFromUsdRates({ EUR: 0.8 });
const ARGS = { dryRun: true, report: "" };
// Slow and fast shops, so they finish in another order than they start.
const uneven = (site: string) => 200 + (site.length % 7) * 1500;

describe("the weekly snapshot across shops", () => {
    test("keeps every per-site rule while shops overlap", async () => {
        const slow = "User-agent: *\nCrawl-delay: 20\n";
        const { clock, asked, fetcher } = shops(uneven, (url) =>
            url === "https://aifitlab.com/robots.txt" ? new Response(slow) : undefined,
        );
        await clock.run(() => runSnapshot(ARGS, fetcher, FX));

        for (const requests of bySite(asked)) {
            const delay = requests[0]?.site === "aifitlab.com" ? 20_000 : 5000;
            for (const [i, r] of requests.entries()) {
                const before = requests[i - 1];
                if (!before) continue;
                expect(r.start - before.start).toBeGreaterThanOrEqual(delay);
                expect(r.start).toBeGreaterThanOrEqual(before.end);
            }
        }
        const robots = asked.filter((a) => a.url.endsWith("/robots.txt"));
        expect(new Set(robots.map((a) => a.url)).size).toBe(robots.length);
        // Shops do overlap, and never more than four of them.
        expect(mostAtOnce(asked)).toBeGreaterThan(1);
        expect(mostAtOnce(asked)).toBeLessThanOrEqual(4);
    });

    test("reports in catalog order, whichever shop answers first", async () => {
        const { clock, fetcher } = shops(uneven, (url) =>
            url.includes("robotis") ? new Response("", { status: 500 }) : undefined,
        );
        const report = await clock.run(() => runSnapshot(ARGS, fetcher, FX));
        const order = targets()
            .filter((t) => !(t.override.skip ?? NO_PRICE_PAGES[t.url]))
            .map((t) => t.actuatorId);
        const inOrder = (ids: string[]) => order.filter((id) => ids.includes(id));
        const added = report.added.map((r) => r.actuatorId);
        const review = report.review.map((r) => r.record.actuatorId);
        const failed = report.failures.map((f) => f.actuatorId);

        expect(added).toEqual(inOrder(added));
        expect(review).toEqual(inOrder(review));
        expect(failed).toEqual(inOrder(failed));
        expect(failed.length).toBeGreaterThan(0);
        expect(added.length + review.length + failed.length).toBe(order.length);
    });

    test("limited shops share one 30 minute waiting budget", async () => {
        const { clock, asked, fetcher } = shops(uneven, (url) =>
            url.endsWith("/robots.txt")
                ? undefined
                : new Response("", { status: 429, headers: { "retry-after": "300" } }),
        );
        const report = await clock.run(() => runSnapshot(ARGS, fetcher, FX));
        const pages = asked.filter((a) => !a.url.endsWith("/robots.txt"));
        const retries = pages.length - new Set(pages.map((a) => a.url)).size;
        // Six waits of five minutes; every other limited shop is left alone.
        expect(retries).toBe(6);
        expect(report.added).toEqual([]);
        expect(
            report.failures.some((f) => f.reason.includes("wait budget used up")),
        ).toBe(true);
    });
});

describe("two pages that redirect to one shop", () => {
    const SHOP = "https://shop.example.com/p";
    const redirect = () =>
        new Response("", { status: 302, headers: { location: SHOP } });

    test("the second waits out the first one's Retry-After", async () => {
        const { clock, asked, fetcher } = shops(
            () => 100,
            (url, nth) => {
                if (url.endsWith("/robots.txt")) return undefined;
                if (url !== SHOP) return redirect();
                return nth === 0
                    ? new Response("", {
                          status: 429,
                          headers: { "retry-after": "42" },
                      })
                    : undefined;
            },
        );
        const both = await clock.run(() =>
            Promise.all([
                fetcher.get("https://a.example.org/x"),
                fetcher.get("https://b.example.net/y"),
            ]),
        );
        expect(both.map((r) => r.status)).toEqual([200, 200]);
        const [first, second, third] = asked.filter((a) => a.url === SHOP);
        expect(asked.filter((a) => a.url === SHOP)).toHaveLength(3);
        expect((second?.start ?? 0) - (first?.end ?? 0)).toBeGreaterThanOrEqual(42_000);
        expect((third?.start ?? 0) - (second?.start ?? 0)).toBeGreaterThanOrEqual(5000);
    });

    test("a refusal stops the second before it asks", async () => {
        const { clock, asked, fetcher } = shops(
            () => 100,
            (url) => {
                if (url.endsWith("/robots.txt")) return undefined;
                if (url !== SHOP) return redirect();
                return new Response("", {
                    status: 429,
                    headers: { "cf-mitigated": "challenge" },
                });
            },
        );
        const both = await clock.run(() =>
            Promise.allSettled([
                fetcher.get("https://a.example.org/x"),
                fetcher.get("https://b.example.net/y"),
            ]),
        );
        expect(both.map((r) => r.status)).toEqual(["rejected", "rejected"]);
        expect(asked.filter((a) => a.url === SHOP)).toHaveLength(1);
    });
});
