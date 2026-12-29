import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { HUMANOIDS, humanoidTotals } from "@/humanoids";
import { METAL_IDS, getMetal } from "@/supply-chain/metals/elements";
import { MAGNET_GRADES } from "@/supply-chain/metals/grades";
import {
    HUMANOID_DY_FRACTION,
    MASS_TIERS,
    humanoidMass,
    massRangeText,
    massText,
    massTier,
} from "@/supply-chain/metals/humanoid-mass";
import { METAL_PHOTOS, PHOTO_LICENCES } from "@/supply-chain/metals/photos";
import {
    PRICE_TIERS,
    metalPrice,
    tierBand,
    tierEvidence,
    tierRange,
} from "@/supply-chain/metals/price-tier";
import { sortedPoints } from "@/supply-chain/metals/prices";
import sharp from "sharp";

const PUBLIC = "frontend/public";

describe("price tiers", () => {
    test("bands start at zero, rise and are numbered in order", () => {
        expect(PRICE_TIERS[0]?.from).toBe(0);
        PRICE_TIERS.forEach((b, i) => {
            expect(b.tier).toBe((i + 1) as typeof b.tier);
            if (i > 0) expect(b.from).toBeGreaterThan(PRICE_TIERS[i - 1]?.from ?? 0);
        });
    });

    test("a price on a threshold lands in the band it opens", () => {
        expect(
            [0, 9.99, 10, 49, 50, 150, 499, 500, 9000].map((v) => tierBand(v).tier),
        ).toEqual([1, 1, 2, 2, 3, 4, 4, 5, 5]);
        expect(PRICE_TIERS.map((b) => tierRange(b.tier))).toEqual([
            "under $10",
            "$10 to $50",
            "$50 to $150",
            "$150 to $500",
            "over $500",
        ]);
    });

    test("each metal's tier comes from the latest reading of its series", () => {
        for (const id of METAL_IDS) {
            const { band, series, reading } = metalPrice(id);
            expect(series.element).toBe(id);
            expect(reading).toEqual(sortedPoints(series).at(-1) as typeof reading);
            expect(band).toEqual(tierBand(reading.value.value));
        }
        expect(METAL_IDS.map((id) => metalPrice(id).band.tier)).toEqual([
            3, 3, 4, 5, 1, 2,
        ]);
    });

    test("rare earths compare one form, market, basis and date; cobalt is the exception", () => {
        const like = (id: (typeof METAL_IDS)[number]) => {
            const { series, reading } = metalPrice(id);
            return [series.form, series.market, reading.basis, reading.date].join(" ");
        };
        const rare = METAL_IDS.filter((id) => getMetal(id)?.class !== "transition");
        expect(rare).toHaveLength(5);
        expect(new Set(rare.map(like)).size).toBe(1);
        expect(like("co")).toStartWith("metal lme annual-average");
        expect(tierEvidence().sources.length).toBeGreaterThan(0);
    });
});

describe("grams in one humanoid", () => {
    test("steps start at zero and rise; only none has no step", () => {
        expect(MASS_TIERS[0]?.from).toBe(0);
        MASS_TIERS.forEach((b, i) => {
            expect(b.tier).toBe((i + 1) as typeof b.tier);
            if (i > 0) expect(b.from).toBeGreaterThan(MASS_TIERS[i - 1]?.from ?? 0);
        });
        expect([0, 1, 19, 20, 40, 99, 100, 499, 500].map(massTier)).toEqual([
            null,
            1,
            1,
            2,
            3,
            3,
            4,
            4,
            5,
        ]);
    });

    test("tiers and text follow the model", () => {
        expect(
            METAL_IDS.map((id) => [
                humanoidMass(id).tier,
                massText(id),
                massRangeText(id),
            ]),
        ).toEqual([
            [5, "~750 g", "450 to 1,100 g"],
            [4, "~200 g", "100 to 350 g"],
            [3, "~55 g", "35 to 80 g"],
            [1, "~15 g", "0 to 45 g"],
            [null, "none typical", "none typical"],
            [2, "~30 g", "10 to 70 g"],
        ]);
        for (const id of METAL_IDS) {
            const { grams } = humanoidMass(id);
            expect(grams.sources.length).toBeGreaterThan(0);
            if (!grams.range) continue;
            expect(grams.confidence).toBe("modeled");
            expect(grams.range[0]).toBeLessThan(grams.value);
            expect(grams.range[1]).toBeGreaterThan(grams.value);
        }
    });

    test("Dy is half of the mean of the H and SH grades, as the source assumes", () => {
        const dy = (id: string) =>
            MAGNET_GRADES.find((g) => g.id === id)?.dy.value ?? 0;
        expect(HUMANOID_DY_FRACTION.value).toBeCloseTo((dy("h") + dy("sh")) / 4, 6);
        expect(humanoidMass("dy").grams.range).toEqual([35, 79]);
    });

    test("joint-by-joint totals run lower, as the note says", () => {
        const nd = HUMANOIDS.map((h) => humanoidTotals(h).reeKg.nd.value * 1000).sort(
            (a, b) => a - b,
        );
        expect(nd[Math.floor(nd.length / 2)]).toBeLessThan(
            humanoidMass("nd").grams.value,
        );
    });
});

describe("metal photos", () => {
    test("every metal has a small square photo with an open licence and credit", async () => {
        expect(Object.keys(METAL_PHOTOS).sort()).toEqual([...METAL_IDS].sort());
        for (const id of METAL_IDS) {
            const p = METAL_PHOTOS[id];
            expect(p.alt).toStartWith(`${getMetal(id)?.name}: `);
            expect(p.sourceUrl).toStartWith("https://commons.wikimedia.org/wiki/File:");
            expect(p.author).not.toBe("");
            expect(p.authorUrl).toStartWith("https://");
            expect(PHOTO_LICENCES[p.licence]).toStartWith(
                "https://creativecommons.org/",
            );
            // Open means no NonCommercial and no NoDerivatives clause.
            expect(p.licence).not.toMatch(/\b(NC|ND)\b/);
            expect(p.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            const file = join(PUBLIC, p.path);
            expect(existsSync(file)).toBe(true);
            expect(statSync(file).size).toBeLessThan(80 * 1024);
            const meta = await sharp(file).metadata();
            expect([meta.format, meta.width, meta.height]).toEqual(["webp", 360, 360]);
        }
    });

    test("no photo file is without a record", () => {
        const recorded = new Set(Object.values(METAL_PHOTOS).map((p) => p.path));
        for (const f of readdirSync(join(PUBLIC, "metal-photos")))
            expect(recorded.has(`/metal-photos/${f}`)).toBe(true);
    });
});
