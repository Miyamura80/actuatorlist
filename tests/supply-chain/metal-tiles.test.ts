import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
    HUMANOIDS,
    type HumanoidTotals,
    fleetSpread,
    humanoidTotals,
} from "@/humanoids";
import { sourceOf } from "@/humanoids/sources";
import { METAL_IDS, getMetal } from "@/supply-chain/metals/elements";
import {
    COBALT_FRACTION,
    MASS_BASIS,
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
import { NDFEB_PER_HUMANOID } from "@/supply-chain/perspective";
import { getSource } from "@/supply-chain/sources";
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
            3, 3, 4, 5, 1, 3,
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
        expect(like("co")).toStartWith("metal lme monthly-average");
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
        expect(massTier(0)).toBeNull();
        for (const { tier, from } of MASS_TIERS.slice(1)) {
            expect(massTier(from)).toBe(tier);
            expect(massTier(from - 0.1)).toBe((tier - 1) as typeof tier);
        }
    });

    // Worked out here from /humanoids' own totals, so new robots move both.
    const totals = HUMANOIDS.map(humanoidTotals);
    const sorted = (kg: (t: HumanoidTotals) => number) =>
        totals.map((t) => kg(t) * 1000).sort((a, b) => a - b);
    const middle = (xs: number[]) => {
        const upper = xs[Math.floor(xs.length / 2)] ?? 0;
        return xs.length % 2 ? upper : (upper + (xs[xs.length / 2 - 1] ?? 0)) / 2;
    };

    test("Nd, Pr, Dy and Tb equal the median robot on /humanoids", () => {
        for (const id of ["nd", "pr", "dy", "tb"] as const) {
            const all = sorted((t) => t.reeKg[id].value);
            const { grams } = humanoidMass(id);
            expect(grams.value).toBeCloseTo(middle(all), 1);
            expect(grams.range?.[0]).toBeCloseTo(all[0] ?? 0, 1);
            expect(grams.range?.[1]).toBeCloseTo(all.at(-1) ?? 0, 1);
        }
    });

    test("cobalt is its share of the same median magnet mass; samarium is none", () => {
        const magnet = middle(sorted((t) => t.magnetMassKg.value));
        expect(humanoidMass("co").grams.value).toBeCloseTo(
            magnet * COBALT_FRACTION.value,
            0,
        );
        expect(humanoidMass("sm")).toMatchObject({ tier: null, grams: { value: 0 } });
        expect(massText("sm")).toBe("none typical");
        expect(massRangeText("sm")).toBe("none typical");
    });

    test("the spread takes the middle robot, or the mean of the middle two", () => {
        const kg = (t: HumanoidTotals) => t.magnetMassKg.value;
        const by = [...HUMANOIDS].sort(
            (a, b) => kg(humanoidTotals(a)) - kg(humanoidTotals(b)),
        );
        const m = by.slice(0, 4).map((h) => kg(humanoidTotals(h)));
        const [a = 0, b = 0, c = 0, d = 0] = m;
        const shuffled = [by[2], by[0], by[1]].flatMap((h) => h ?? []);
        expect(fleetSpread(kg, shuffled)).toEqual({ low: a, median: b, high: c });
        const four = [by[3], ...shuffled].flatMap((h) => h ?? []);
        expect(fleetSpread(kg, four)).toEqual({ low: a, median: (b + c) / 2, high: d });
    });

    test("the note counts the robots and the published estimate is higher", () => {
        expect(MASS_BASIS).toContain(`median of ${HUMANOIDS.length} robots`);
        const [low = 0, high = 0] = NDFEB_PER_HUMANOID.range ?? [];
        expect(MASS_BASIS).toContain(`${low} to ${high} kg`);
        const publisher = getSource(NDFEB_PER_HUMANOID.sources[0] ?? "")?.publisher;
        expect(MASS_BASIS).toContain(publisher ?? "missing");
        expect(low * 1000).toBeGreaterThan(middle(sorted((t) => t.magnetMassKg.value)));
    });

    test("every source /humanoids gives for the split has a match here", () => {
        const cited = totals[0]?.reeKg.nd.sources ?? [];
        const here = humanoidMass("nd").grams.sources.map((id) => getSource(id)?.url);
        expect(here).toHaveLength(cited.length);
        // FAI serves one article on two hosts, so compare the last path part.
        const slug = (url = "") => url.replace(/\/$/, "").split("/").at(-1);
        expect(here.map(slug)).toEqual(cited.map((id) => slug(sourceOf(id).url)));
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
