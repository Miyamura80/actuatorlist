import { describe, expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import {
    HISTORY_RECORDS,
    PRICE_POINTS,
    type PricePoint,
    actuatorsWithHistory,
    groupStats,
    historyFor,
    isPriced,
    lagCorrelations,
    metalsOverlay,
    pearson,
    priceIndex,
    quantile,
    yearChange,
    yearFraction,
} from "@/prices";
import { pricesLicenceErrors } from "@/prices/licence";
import { CATALOG_PRICE_DATE, getTrendChart } from "@/trends";

const point = (
    actuatorId: string,
    date: string,
    priceUsd: number,
    torqueNm = 10,
): PricePoint => ({
    actuatorId,
    date,
    priceUsd,
    currency: "USD",
    originalPrice: priceUsd,
    fxRate: 1,
    url: "https://example.com",
    method: "manual",
    sources: [],
    torqueNm,
    usdPerNm: priceUsd / torqueNm,
});

// The day a catalog price without an in-stock reading has: the catalog month, or
// later when a sold-out listing first showed it then.
function firstShown(id: string, usd: number | null): string {
    const day = HISTORY_RECORDS.find(
        (r) =>
            r.actuatorId === id &&
            r.outOfStock &&
            r.priceUsd === usd &&
            r.date >= CATALOG_PRICE_DATE,
    )?.date;
    return !day || day.startsWith(CATALOG_PRICE_DATE) ? CATALOG_PRICE_DATE : day;
}

describe("merged history", () => {
    test("every /trends price point is a history point with its sources", () => {
        const chart = getTrendChart("actuator-prices");
        const past = chart?.series.flatMap((s) =>
            s.points
                .filter((p) => !p.sources[0]?.startsWith("catalog:"))
                .map((p) => [s.actuatorId, p]),
        );
        expect(past?.length).toBeGreaterThan(5);
        for (const [id, p] of past ?? []) {
            const match = historyFor(id as string).find(
                (h) => h.date === (p as { date: string }).date,
            );
            expect(match?.sources).toEqual((p as { sources: string[] }).sources);
            expect(match?.method).toBe(
                (p as { sources: string[] }).sources.some((s) => s.startsWith("wb-"))
                    ? "wayback"
                    : "manual",
            );
        }
    });

    test("every priced catalog actuator ends on its catalog price or its latest snapshot from the catalog month on", () => {
        // An in-stock snapshot taken in the catalog month supersedes the
        // catalog price (build() drops the catalog point); an out-of-stock one
        // does not, and is skipped as a listed price.
        for (const a of ACTUATORS.filter((x) => x.price_usd != null)) {
            const points = historyFor(a.id);
            const last = points.filter(isPriced).at(-1);
            const monthSnaps = HISTORY_RECORDS.filter(
                (r) =>
                    r.actuatorId === a.id &&
                    !r.outOfStock &&
                    points.some(
                        (p) => isPriced(p) && p.sources[0] === `url:${p.url}`,
                    ) &&
                    r.date.startsWith(CATALOG_PRICE_DATE),
            );
            const catalog = points.filter((p) => p.sources[0] === `catalog:${a.id}`);
            // Snapshots taken after the catalog month (the weekly pipeline
            // keeps running) sort after the catalog price and end the series.
            const latestSnap = HISTORY_RECORDS.filter(
                (r) =>
                    r.actuatorId === a.id &&
                    !r.outOfStock &&
                    !r.otherOption &&
                    r.date.slice(0, CATALOG_PRICE_DATE.length) >= CATALOG_PRICE_DATE,
            )
                .map((r) => r.date)
                .sort()
                .at(-1);
            // A "manual" record at the catalog price is the reading that price
            // came from, so it replaces the point at the catalog month.
            const ownReading = HISTORY_RECORDS.some(
                (r) =>
                    r.actuatorId === a.id &&
                    r.method === "manual" &&
                    r.priceUsd === a.price_usd,
            );
            if (monthSnaps.length > 0 || ownReading) {
                expect({ id: a.id, catalog }).toEqual({ id: a.id, catalog: [] });
            } else {
                expect(catalog.length).toBe(1);
            }
            if (latestSnap) {
                expect(last?.sources[0]).toStartWith("url:");
                expect(last?.date).toBe(latestSnap);
            } else {
                expect(last?.date).toBe(firstShown(a.id, a.price_usd));
                expect(last?.priceUsd).toBe(a.price_usd as number);
                expect(last?.sources).toEqual([`catalog:${a.id}`]);
            }
        }
        // Every priced actuator has a history; snapshots may add unpriced ones.
        const withHistory = new Set(actuatorsWithHistory());
        for (const a of ACTUATORS.filter((x) => x.price_usd != null))
            expect(withHistory.has(a.id)).toBe(true);
        const priced = new Set(
            ACTUATORS.filter((a) => a.price_usd != null).map((a) => a.id),
        );
        const snapshotted = new Set(HISTORY_RECORDS.map((r) => r.actuatorId));
        const trended = new Set(
            (getTrendChart("actuator-prices")?.series ?? []).map(
                (s) => s.actuatorId ?? s.id,
            ),
        );
        for (const id of withHistory)
            expect({
                id,
                known: priced.has(id) || snapshotted.has(id) || trended.has(id),
            }).toEqual({ id, known: true });
    });

    test("a catalog price read at a shop keeps that day and page", () => {
        for (const [id, page, variant] of [
            ["feetech-sts3250", "feetech-sts3250-servo-motor", "ST-3250-C002"],
            ["feetech-sts3215", "feetech-sts3215-servo-motor", "ST-3215-C018"],
        ] as const) {
            const price = ACTUATORS.find((a) => a.id === id)?.price_usd as number;
            const read = historyFor(id).find((p) => p.method === "manual");
            expect(read?.priceUsd).toBe(price);
            expect(read?.date).toBe("2026-12-29");
            expect(read?.url).toBe(`https://aifitlab.com/products/${page}`);
            expect(read?.variant).toContain(variant);
            expect(historyFor(id).some((p) => p.date === CATALOG_PRICE_DATE)).toBe(
                false,
            );
        }
    });

    test("every point records method, url and FX rate", () => {
        for (const p of PRICE_POINTS) {
            expect(p.url.length).toBeGreaterThan(0);
            expect(p.fxRate).toBeGreaterThan(0);
            expect(p.method).toBeTruthy();
        }
    });

    test("the committed history passes the audit", () => {
        expect(pricesLicenceErrors()).toEqual([]);
    });

    test("1-year change carries the last earlier price forward", () => {
        // Expected values come from the history itself, so the test holds as
        // weekly snapshots and back-fills add points.
        for (const id of actuatorsWithHistory()) {
            const priced = historyFor(id).filter(isPriced);
            const to = priced.at(-1);
            const yc = yearChange(id);
            if (!to) {
                expect(yc).toBeNull();
                continue;
            }
            const cutoff = yearFraction(to.date) - 1 + 1e-9;
            const from = priced.filter((p) => yearFraction(p.date) <= cutoff).at(-1);
            if (!from) {
                expect({ id, yc }).toEqual({ id, yc: null });
                continue;
            }
            expect({ id, from: yc?.from.date }).toEqual({ id, from: from.date });
            expect(yc?.change).toBeCloseTo(to.priceUsd / from.priceUsd - 1, 6);
        }
        expect(yearChange("dynamixel-xm430-w350-t")).not.toBeNull();
    });

    test("fractional years", () => {
        expect(yearFraction("2024")).toBe(2024.5);
        expect(yearFraction("2024-01")).toBeCloseTo(2024 + 0.5 / 12, 6);
        expect(yearFraction("2024-07-01")).toBeGreaterThan(2024.5);
    });
});

describe("distribution", () => {
    test("quantiles interpolate", () => {
        expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
        expect(quantile([5], 0.25)).toBe(5);
    });

    test("groups by country with one value per actuator", () => {
        const year = Number(CATALOG_PRICE_DATE.slice(0, 4));
        const groups = groupStats("country", year);
        const total = groups.reduce((s, g) => s + g.n, 0);
        const ids = groups.flatMap((g) => g.values.map((v) => v.actuatorId));
        // One value per actuator, for exactly the actuators priced that year
        // (catalog prices plus any snapshot of an actuator the catalog lacks
        // a price for), so new snapshots do not break the count.
        expect(total).toBe(ids.length);
        expect(new Set(ids).size).toBe(ids.length);
        const pricedThatYear = new Set(
            PRICE_POINTS.filter(
                (p) =>
                    isPriced(p) && p.usdPerNm !== null && p.date.startsWith(`${year}`),
            ).map((p) => p.actuatorId),
        );
        expect([...ids].sort()).toEqual([...pricedThatYear].sort());
        for (const a of ACTUATORS.filter(
            (x) => x.price_usd != null && x.peak_torque_nm,
        ))
            expect(pricedThatYear.has(a.id)).toBe(true);
        const sorted = groups.map((g) => g.median);
        expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
        for (const g of groups)
            expect(
                g.min <= g.q1 && g.q1 <= g.median && g.median <= g.q3 && g.q3 <= g.max,
            ).toBe(true);
    });
});

describe("price index vs NdPr", () => {
    test("chains the mean yearly change across actuators", () => {
        const idx = priceIndex([
            point("a", "2020", 100),
            point("a", "2022", 81),
            point("b", "2021", 50),
            point("b", "2022", 45),
        ]);
        expect(idx.map((i) => i.year)).toEqual([2020, 2021, 2022]);
        expect(idx[0]?.value).toBe(100);
        expect(idx[1]?.value).toBeCloseTo(90, 0);
        // 2021 to 2022: a falls 10%, b falls 10%.
        expect(idx[2]?.value).toBeCloseTo(81, 0);
        expect(idx[2]?.actuators).toBe(2);
    });

    test("lagged correlation uses yearly changes and skips carried metal years", () => {
        const index = [100, 110, 99, 120, 130].map((value, i) => ({
            year: 2020 + i,
            value,
            actuators: 1,
        }));
        const metal = [50, 55, 49.5, 60, 60].map((usdPerKg, i) => ({
            year: 2020 + i,
            usdPerKg,
            carried: i === 4,
            date: String(2020 + i),
            sources: [],
        }));
        const [lag0] = lagCorrelations(index, metal);
        expect(lag0?.n).toBe(3);
        expect(lag0?.r).toBeCloseTo(1, 6);
        expect(pearson([1, 2], [1, 2])).toBeNull();
    });

    test("the live overlay reads NdPr oxide from /metals", () => {
        const o = metalsOverlay();
        expect(o.index.length).toBeGreaterThan(3);
        expect(o.metal.length).toBeGreaterThan(3);
        expect(o.lags.map((l) => l.lag)).toEqual([0, 1, 2]);
    });
});
