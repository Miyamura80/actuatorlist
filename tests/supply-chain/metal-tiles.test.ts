import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { METAL_IDS, getMetal } from "@/supply-chain/metals/elements";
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
