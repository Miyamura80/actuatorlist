import { describe, expect, test } from "bun:test";
import {
    DEMAND_VIEWS,
    MAGNET_APPLICATIONS,
    MARKET_SIZE,
    METAL_MARKET_PATH,
    METAL_USES,
    METAL_VALUE_2024,
    ND_BY_USE,
    UNSPLIT_METALS,
    VALUE_BASIS,
    chartSeries,
    magnetMetalValue2024,
} from "@/supply-chain/metals/demand";
import {
    MAGNET_PRICE,
    MAGNET_TOTALS,
    MAGNET_USD_NOTES,
    METAL_FLOWS,
    METAL_USD,
    ND_USE_VALUE,
    ROBOT_VALUES,
} from "@/supply-chain/metals/demand-value";
import { METAL_IDS } from "@/supply-chain/metals/elements";
import { getMetalRegion } from "@/supply-chain/metals/regions";
import { get } from "./agent-helpers";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("/metals/market", () => {
    test("serves HTML and a markdown twin, and is not a region", async () => {
        expect(getMetalRegion("market")).toBeUndefined();
        const res = await get(METAL_MARKET_PATH);
        expect(res.status).toBe(200);
        expect(await res.text()).toContain("<title>Magnet metal market");
        const md = await (await get(`${METAL_MARKET_PATH}.md`)).text();
        expect(md).toContain("# Magnet metal market");
        expect(md).toContain("## Sources");
        expect(md).toContain("$6.4B");
        expect(md).not.toContain("undefined");
    });

    test("is in the sitemap and llms.txt", async () => {
        expect(await (await get("/sitemap.xml")).text()).toContain("/metals/market<");
        expect(await (await get("/llms.txt")).text()).toContain("/metals/market.md");
    });

    test("each metal's uses add up to the whole, and every metal is accounted for", () => {
        for (const m of METAL_USES)
            expect(sum(m.shares.map((s) => s.share.value))).toBeCloseTo(1, 9);
        const seen = [...METAL_USES, ...UNSPLIT_METALS].map((m) => m.metal);
        expect(seen.sort()).toEqual([...METAL_IDS].sort());
    });

    test("magnet uses match the DOE totals and neodymium uses add up to 100%", () => {
        const total = (y: 2020 | 2030 | 2050) =>
            sum(MAGNET_APPLICATIONS.map((a) => a.tonnes[y].value));
        expect(total(2020)).toBeCloseTo(119200, 3);
        expect(total(2030)).toBeCloseTo(387000, 3);
        // The printed rows add up to 753.1 kt against a printed total of 753.2.
        expect(Math.abs(total(2050) - 753200)).toBeLessThanOrEqual(101);
        expect(sum(ND_BY_USE.map((s) => s.value.value))).toBeCloseTo(1, 9);
    });

    test("our 2024 values are modeled and show their arithmetic", () => {
        for (const s of METAL_VALUE_2024) {
            expect(s.value.confidence).toBe("modeled");
            expect(s.value.note).toContain("Our estimate");
        }
        expect(magnetMetalValue2024() / 1e9).toBeCloseTo(7.08, 1);
        // The sentence beside both totals quotes them, so it must track the data.
        expect(VALUE_BASIS).toContain(`$${(magnetMetalValue2024() / 1e9).toFixed(2)}B`);
        expect(VALUE_BASIS).toContain(`$${MARKET_SIZE.reeValue.value / 1e9}B`);
    });

    test("every chart has one unit, cited points and years in order", () => {
        for (const v of DEMAND_VIEWS) {
            expect(new Set(v.series.map((s) => s.unit)).size).toBe(1);
            for (const s of v.series.map(chartSeries)) {
                expect(s.sources.length).toBeGreaterThan(0);
                const years = s.points.map((p) => p.year);
                expect(years).toEqual([...years].sort((a, b) => a - b));
            }
        }
    });

    test("dollars per use add up to each metal, and samarium is never priced", () => {
        for (const [metal, value] of Object.entries(METAL_USD)) {
            const flows = METAL_FLOWS.filter((f) => f.metal === metal);
            // Each flow is rounded to the nearest $10M or finer.
            expect(
                Math.abs(sum(flows.map((f) => f.usd ?? 0)) - (value?.value ?? 0)),
            ).toBeLessThanOrEqual(2e7);
        }
        const sm = METAL_FLOWS.filter((f) => f.metal === "sm");
        expect(sm.length).toBeGreaterThan(0);
        expect(sm.every((f) => f.usd === undefined)).toBe(true);
        expect(METAL_USD.sm).toBeUndefined();
    });

    test("every converted figure is marked as ours, at one constant price", () => {
        expect(MAGNET_TOTALS.map((t) => t.usd / t.tonnes / 1000)).toEqual(
            MAGNET_TOTALS.map(() => expect.closeTo(MAGNET_PRICE.value, 6)),
        );
        const cobalt = DEMAND_VIEWS.find((v) => v.id === "cobalt-value");
        expect(cobalt?.series.every((s) => s.own)).toBe(true);
        const converted = [
            ...ROBOT_VALUES.map((r) => r.usd),
            ...ND_USE_VALUE.map((s) => s.value),
            ...(cobalt?.series.flatMap((s) => s.points.map((p) => p.value)) ?? []),
        ];
        for (const v of converted) {
            expect(v.unit).toBe("USD");
            expect(v.confidence).toBe("modeled");
            expect(v.note).toContain("Our estimate");
        }
        // Robot rows: oxide tonnes are priced as they stand, element is converted.
        expect(ROBOT_VALUES.map((r) => r.usd.value / 1e6)).toEqual([
            84, 570, 1320, 5530,
        ]);
    });

    test("robot tonnes share one basis, with the published figure kept", async () => {
        for (const r of ROBOT_VALUES) {
            const factor = r.weight === "element" ? 0.865 : 1;
            expect(r.oxide.value * factor).toBeCloseTo(r.value.value, 6);
            expect(r.oxide.confidence).toBe("modeled");
            for (const s of r.value.sources) expect(r.oxide.sources).toContain(s);
        }
        const md = await (await get(`${METAL_MARKET_PATH}.md`)).text();
        const row = (start: string) => md.split("\n").find((r) => r.startsWith(start));
        expect(row("| Everything, 2024 |")).toMatch(
            /100\.6 kt.*\(model.*87 kt.* of element/,
        );
        expect(row("| 10 million humanoids")).toMatch(
            /10\.4 kt.*\(model.*9 kt.* of element/,
        );
        expect(row("| Robots, 2050")).toMatch(/24 kt.*\(model.*24 kt.* of oxide/);
    });

    test("the markdown twin gives dollars and tonnes side by side", async () => {
        const md = await (await get(`${METAL_MARKET_PATH}.md`)).text();
        expect(md).toContain("| Nd + Pr | NdFeB magnets | $4.42B |");
        expect(md).toContain("| Samarium | SmCo magnets | not priced |");
        expect(md).toMatch(/\| EV motors \| sintered \| \$240M \(~7\.3 kt/);
        expect(md).toContain("Cobalt demand at 2024 prices");
    });

    test("is listed on /index", async () => {
        expect(await (await get("/index")).text()).toContain(
            `href="${METAL_MARKET_PATH}"`,
        );
    });

    test("the download gives tonnes beside dollars for every metal and use", async () => {
        const md = await (await get(`${METAL_MARKET_PATH}.md`)).text();
        const rows = md.split("\n");
        const row = (start: string) => rows.find((r) => r.startsWith(start));
        expect(row("| Nd + Pr | NdFeB magnets")).toContain("| $4.42B | 69.6 kt |");
        expect(row("| Samarium | SmCo magnets")).toContain(
            "| not priced | not published |",
        );
        expect(row("| Cobalt | ~$") ?? row("| Cobalt | $")).toContain("222 kt");
        expect(row("| Industrial robots |")).toContain("6.96 kt");
    });

    test("says why our magnet dollars sit below the published sales forecast", () => {
        const note = MAGNET_USD_NOTES.find((n) => n.startsWith("Lower than"));
        expect(note).toContain("$22B in 2025 and $30B in 2030");
        expect(note).toContain("uncut block");
    });
});
