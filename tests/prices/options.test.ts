import { describe, expect, test } from "bun:test";
import { fxFromUsdRates } from "../../scripts/price-snapshot/currency";
import { readPage } from "../../scripts/price-snapshot/extract";
import { optionGroups } from "../../scripts/price-snapshot/extract/cubemars";
import { PoliteFetcher } from "../../scripts/price-snapshot/fetch";
import { toOutcome } from "../../scripts/price-snapshot/record";
import { causeOf } from "../../scripts/price-snapshot/report";
import { OVERRIDES, type Target, targets } from "../../scripts/price-snapshot/targets";
import { runBackfill } from "../../scripts/price-snapshot/wayback";
import { ACTUATORS } from "../../src/catalog";
import { historyFor, isPriced, latestPoint } from "../../src/prices";

// SYNTHETIC pages: written for these tests in the shape of the shop's option
// buttons, with invented ids and prices. Not copies of a real page.
type Choice = [id: string, label: string];
const group = (name: string, choices: Choice[]) =>
    `<li><div class="dt">${name}：</div>${choices
        .map(
            ([id, label]) =>
                `<a id="xuan_a_${id}" href="javascript:"> <div class="value-label">${label} </div> </a>`,
        )
        .join("")}</li>`;
const page = (...groups: string[]) =>
    `<script type="application/ld+json">{"@type":"Product","name":"M","offers":{"@type":"Offer","price":"70.00","priceCurrency":"USD"}}</script>
     <strong class="p-price">$70.00</strong><ul id="choose">${groups.join("")}</ul>
     <script>var goodsId = 9;</script>`;
const BOARDS = group("Driver Board", [
    ["1", "NO"],
    ["2", "CAN"],
    ["3", "CAN FD"],
]);
const priceOf = (result: string, attr_num = "5") =>
    JSON.stringify({ err_msg: "", result, attr_num });

const URL_ = "https://shop.example/product/m.html";
async function read(html: string, prices: Record<string, string>, label = "CAN") {
    const asked: string[] = [];
    const fetcher = new PoliteFetcher({
        delayMs: 0,
        resolve: async () => ["93.184.216.34"],
        sleep: async () => {},
        fetchImpl: async (url) => {
            if (url.endsWith("/robots.txt")) return new Response("");
            if (url === URL_) return new Response(html);
            const attr = new URL(url).searchParams.get("attr") ?? "";
            asked.push(attr);
            const body = prices[attr];
            return body === undefined
                ? new Response("", { status: 500 })
                : new Response(body);
        },
    });
    const option = { group: "Driver Board", label };
    const target: Target = {
        ...(targets(["cubemars-ak60-6"])[0] as Target),
        url: URL_,
        override: { option },
    };
    const out = toOutcome({
        target,
        ...(await readPage(fetcher, URL_, undefined, option)),
        fx: fxFromUsdRates({}),
        date: "2026-12-30",
        url: URL_,
        referenceUsd: 100,
    });
    return { out, asked };
}
const PRICES = {
    "1": priceOf("$70.00"),
    "2": priceOf("$100.00"),
    "3": priceOf("$110.00"),
};

describe("a pinned option", () => {
    test("is read by its own price and named in the record", async () => {
        const { out, asked } = await read(page(BOARDS), PRICES);
        expect(asked).toEqual(["1", "2", "3"]);
        expect(out.kind === "point" && out.record).toMatchObject({
            priceUsd: 100,
            currency: "USD",
            variant: "Driver Board: CAN",
        });
        const fd = await read(page(BOARDS), PRICES, "CAN FD");
        expect(fd.out.kind === "point" && fd.out.record.priceUsd).toBe(110);
    });

    test("sold out is a flag on the point", async () => {
        const { out } = await read(page(BOARDS), {
            ...PRICES,
            "2": priceOf("$100.00", "0"),
        });
        expect(out.kind === "point" && out.record.outOfStock).toBe(true);
    });

    test("gone from the page: held for review with the choices there are", async () => {
        const html = page(
            group("Driver Board", [
                ["1", "NO"],
                ["3", "CAN FD"],
            ]),
        );
        const { out } = await read(html, PRICES);
        expect(out.kind).toBe("review");
        expect(out.kind === "review" && out.options?.map((o) => o.title)).toEqual([
            "Driver Board: NO",
            "Driver Board: CAN FD",
        ]);
    });

    test("one choice without a price: held for review", async () => {
        const { out } = await read(page(BOARDS), { ...PRICES, "2": "" });
        expect(out).toMatchObject({ kind: "review", reason: "read 2 of 3 options" });
    });

    test("no such choice, or an unclear one: no price, never the headline one", async () => {
        const cable = group("Cable", [
            ["7", "Short"],
            ["8", "Long"],
        ]);
        for (const [html, prices] of [
            [page(), PRICES],
            [page(cable), PRICES],
            [page(BOARDS, BOARDS), PRICES],
            [page(BOARDS, cable), PRICES],
            [page(BOARDS), {}],
            [page(BOARDS), { "1": "<html>", "2": "null", "3": "{}" }],
        ] as [string, Record<string, string>][]) {
            const { out } = await read(html, prices);
            expect(out.kind).toBe("failure");
            expect(out.kind === "failure" && causeOf(out.reason)).toStartWith("Pinned");
        }
    });

    test("another group with a single choice goes into the request", async () => {
        const html = page(BOARDS, group("KV", [["4", "KV80"]]));
        expect(optionGroups(html).map((g) => g.name)).toEqual(["Driver Board", "KV"]);
        const { asked } = await read(html, {});
        expect(asked).toEqual(["1,4", "2,4", "3,4"]);
    });

    test("is not back-filled from archived pages, which price the headline only", async () => {
        const report = await runBackfill(["--only=cubemars-ak60-6", "--dry-run"]);
        expect(report.skipped).toHaveLength(1);
        expect(report.added).toEqual([]);
    });
});

describe("CubeMars motors with a driver", () => {
    const motors = ACTUATORS.filter(
        (a) => a.integrated_driver && a.product_url?.includes("cubemars.com"),
    );
    test("are pinned to a driver board and shown at that price", () => {
        expect(motors.length).toBeGreaterThan(4);
        for (const { id, price_usd } of motors) {
            expect(OVERRIDES[id]?.option?.group).toBe("Driver Board");
            expect(OVERRIDES[id]?.option?.label).not.toBe("NO");
            const named = historyFor(id).filter((p) => p.variant);
            for (const p of named) expect(p.variant).toMatch(/^Driver Board: (?!NO$)/);
            // The catalog price is one of those readings.
            expect(named.map((p) => p.priceUsd)).toContain(price_usd as number);
            expect(latestPoint(id)?.otherOption).toBeUndefined();
        }
    });
    test("keep the readings of another option, marked and out of the line", () => {
        for (const { id } of motors) {
            const other = historyFor(id).filter((p) => p.otherOption);
            expect(other.length).toBeGreaterThan(0);
            for (const p of other) {
                expect(isPriced(p)).toBe(false);
                expect(p.note?.length).toBeGreaterThan(20);
            }
        }
    });
});
