import { describe, expect, test } from "bun:test";
import { concentration } from "@/supply-chain/concentration";
import {
    MAGNET_GRADES,
    METAL_IDS,
    METAL_STAGES,
    PRICE_SERIES,
    gradeComposition,
    priceAt,
    priceSpreads,
    reserveTable,
    stageEntry,
    yearsOfSupply,
} from "@/supply-chain/metals";
import { buildersOutsideChina } from "@/supply-chain/metals/builders";
import { linePoints } from "@/supply-chain/metals/prices";
import { getSource } from "@/supply-chain/sources";

describe("priceAt", () => {
    test("returns the annual average for any month of its year", () => {
        const p = priceAt("ndpr-oxide", "2024-06");
        expect(p?.value.value).toBe(55);
        expect(p?.basis).toBe("annual-average");
        expect(p?.carried).toBe(false);
        expect(p?.value.sources).toEqual(["usgs-mcs-2026-ree"]);
    });

    test("prefers the last reading inside the month", () => {
        expect(priceAt("dy-metal-cn", "2026-09")?.value.value).toBe(233.55);
        expect(priceAt("dy-metal-cn", "2026-09")?.date).toBe("2026-09-30");
        expect(priceAt("nd-oxide", "2012-01")?.value.value).toBe(195);
        expect(priceAt("nd-oxide", "2011-12")?.basis).toBe("year-end");
    });

    test("carries the last point forward and says so", () => {
        const p = priceAt("dy-metal-cn", "2026-05");
        expect(p?.value.value).toBe(191.08);
        expect(p?.carried).toBe(true);
        expect(priceAt("ndpr-oxide", "2026-10")?.carried).toBe(true);
    });

    test("is null before the series, for unknown ids and bad months", () => {
        expect(priceAt("ndpr-oxide", "2020-12")).toBeNull();
        expect(priceAt("gold", "2024-01")).toBeNull();
        expect(priceAt("ndpr-oxide", "2024-13")).toBeNull();
        expect(priceAt("ndpr-oxide", "2024")).toBeNull();
    });

    test("converts cobalt from $/lb to $/kg", () => {
        expect(priceAt("co-metal", "2018-03")?.value.value).toBe(72.62);
    });
});

describe("monthly cobalt", () => {
    const co = PRICE_SERIES.find((s) => s.id === "co-metal");
    const monthly = co?.points.filter((p) => p.basis === "monthly-average") ?? [];

    test("each month cites its own open USGS report", () => {
        expect(monthly).toHaveLength(57);
        for (const p of monthly) {
            const src = getSource(p.value.sources[0] ?? "");
            expect(src?.reuse).toBe("open");
            const from = p.date === "2025-06" ? "2025-07" : p.date;
            expect(src?.url).toContain(`mis-${from.replace("-", "")}-`);
        }
    });

    test("twelve months average to the USGS annual figure", () => {
        for (const year of ["2022", "2023", "2024"]) {
            const ms = monthly.filter((p) => p.date.startsWith(year));
            const mean = ms.reduce((t, p) => t + p.value.value, 0) / ms.length;
            const annual = co?.points.find((p) => p.date === year)?.value.value ?? 0;
            expect(ms).toHaveLength(12);
            expect(Math.abs(mean / annual - 1)).toBeLessThan(0.01);
        }
    });

    test("priceAt prefers the month, and the line skips averages it repeats", () => {
        expect(priceAt("co-metal", "2022-03")?.basis).toBe("monthly-average");
        expect(priceAt("co-metal", "2021-10")?.basis).toBe("annual-average");
        const dates = co ? linePoints(co).map((p) => p.date) : [];
        expect(dates).toContain("2020");
        expect(dates).not.toContain("2022");
    });
});

describe("metals dataset", () => {
    test("every price point is US$/kg with sources and an asOf matching its date", () => {
        for (const s of PRICE_SERIES)
            for (const p of s.points) {
                expect(p.value.unit).toBe("USD/kg");
                expect(p.value.sources.length).toBeGreaterThan(0);
                expect(p.date.startsWith(p.value.asOf.slice(0, 4))).toBe(true);
            }
    });

    test("USGS Nd, Pr, Dy, Tb and Sm oxide series cover 2014-2025 with open, per-edition sources", () => {
        const years = Array.from({ length: 12 }, (_, i) => String(2014 + i));
        const avg = (id: string) =>
            new Map(
                (PRICE_SERIES.find((s) => s.id === id)?.points ?? [])
                    .filter((p) => p.basis === "annual-average")
                    .map((p) => [p.date, p]),
            );
        const nd = avg("nd-oxide");
        const dy = avg("dy-oxide");
        const tb = avg("tb-oxide");
        const pr = avg("pr-oxide");
        const sm = avg("sm-oxide");
        for (const series of [nd, dy, tb, pr, sm]) {
            expect([...series.keys()].sort()).toEqual(years);
            for (const p of series.values()) {
                expect(p.value.sources).toHaveLength(1);
                const src = getSource(p.value.sources[0] ?? "");
                expect(src?.publisher).toBe("USGS");
                expect(src?.reuse).toBe("open");
                // Only the latest edition's own year is an estimate.
                expect(p.value.confidence).toBe(
                    p.date === "2025" ? "estimated" : "reported",
                );
            }
        }
        // Settled figures replace the 2021 edition's 2020 estimates.
        expect(nd.get("2020")?.value.value).toBe(49);
        expect(nd.get("2020")?.value.sources).toEqual(["usgs-mcs-2025-ree"]);
        for (const y of years) {
            const n = nd.get(y)?.value.value ?? 0;
            const d = dy.get(y)?.value.value ?? 0;
            const t = tb.get(y)?.value.value ?? 0;
            expect(n).toBeGreaterThan(30);
            expect(n).toBeLessThan(200);
            expect(d).toBeGreaterThan(n);
            expect(t).toBeGreaterThan(d);
        }
    });

    test("Pr and Sm oxide before 2021 come from the Minerals Yearbook", () => {
        const value = (id: string, year: string) =>
            PRICE_SERIES.find((s) => s.id === id)?.points.find(
                (p) => p.basis === "annual-average" && p.date === year,
            )?.value;
        expect(value("pr-oxide", "2014")?.value).toBe(121);
        expect(value("sm-oxide", "2014")?.value).toBe(7);
        expect(value("pr-oxide", "2020")?.sources).toEqual(["usgs-myb-2020-ree"]);
        // Pr tracks Nd within a factor of two; Sm is a cheap light oxide.
        for (let y = 2014; y <= 2025; y++) {
            const pr = value("pr-oxide", String(y))?.value ?? 0;
            const nd = value("nd-oxide", String(y))?.value ?? 1;
            expect(pr / nd).toBeGreaterThan(0.5);
            expect(pr / nd).toBeLessThan(2);
            expect(value("sm-oxide", String(y))?.value ?? 99).toBeLessThan(10);
        }
    });

    test("China domestic is cheaper than export where both exist", () => {
        const spreads = priceSpreads();
        expect(spreads.map((s) => s.element)).toEqual(["nd", "pr", "tb"]);
        for (const s of spreads) expect(s.premium.value).toBeGreaterThan(0);
    });

    test("control concentrates down the chain for neodymium", () => {
        const tops = METAL_STAGES.map((st) => {
            const e = stageEntry("nd", st);
            return e.kind === "shares"
                ? (concentration(e.shares.value)?.top.share ?? 0)
                : 0;
        });
        expect(tops[0]).toBeLessThan(tops[3] ?? 0);
        // Every element x stage is either cited shares or a cited gap.
        for (const m of METAL_IDS)
            for (const st of METAL_STAGES) {
                const e = stageEntry(m, st);
                const sources = e.kind === "shares" ? e.shares.sources : e.sources;
                expect(sources.length).toBeGreaterThan(0);
            }
    });

    test("grade compositions add up and Dy rises with the grade", () => {
        let last = -1;
        for (const g of MAGNET_GRADES) {
            const c = gradeComposition(g.id);
            expect(
                c.ndpr.value + c.dy.value + c.boron.value + c.iron.value,
            ).toBeCloseTo(1, 6);
            expect(c.dy.value).toBeGreaterThan(last);
            last = c.dy.value;
        }
    });

    test("reserves match USGS world totals and give years of supply", () => {
        const ree = reserveTable("ree");
        const sum = ree.rows.reduce((t, r) => t + r.production2025.value, 0);
        expect(Math.abs(sum - ree.world.production2025.value)).toBeLessThan(1000);
        const cn = ree.rows.find((r) => r.country === "CN");
        expect(cn && yearsOfSupply(cn)?.value).toBe(163);
        const co = reserveTable("co");
        expect(co.rows[0]?.country).toBe("CD");
        expect(co.rows.at(-1)?.country).toBe("other");
    });

    test("samarium separation is all China in 2025 and its mining is a labelled proxy", () => {
        const sep = stageEntry("sm", "separation");
        if (sep.kind !== "shares") throw new Error("samarium separation has no split");
        expect(concentration(sep.shares.value)?.top).toEqual({
            country: "CN",
            share: 1,
        });
        for (const [m, st] of [
            ["sm", "mining"],
            ["dy", "metal-alloy"],
            ["tb", "metal-alloy"],
        ] as const) {
            const e = stageEntry(m, st);
            expect(e.kind === "shares" && e.shares.note).toStartWith("Proxy:");
        }
    });

    test("samarium lists only companies with a samarium product past the mine", () => {
        expect(buildersOutsideChina("sm", "mining")).toEqual(
            buildersOutsideChina("nd", "mining"),
        );
        for (const st of ["separation", "metal-alloy", "magnet"] as const) {
            const sm = buildersOutsideChina("sm", st);
            const all = buildersOutsideChina("nd", st).map((c) => c.id);
            expect(sm.length).toBeGreaterThan(0);
            expect(sm.length).toBeLessThan(all.length);
            for (const c of sm) {
                expect(all).toContain(c.id);
                expect((c.products ?? []).join(" ")).toMatch(/samarium|SmCo/i);
            }
        }
        expect(buildersOutsideChina("co", "separation")).toEqual([]);
    });
});
