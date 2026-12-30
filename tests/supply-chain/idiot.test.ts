import { describe, expect, test } from "bun:test";
import { BOM_CASES, flatten, marginCapture, nodeMetrics } from "@/supply-chain/bom";
import {
    BANDS,
    CHAIN_STEPS,
    COMPARED,
    CUTS,
    JOINTS,
    PARTS,
    carMotorMetal,
    cupLostSteelUsd,
    idiotRecords,
    lossOfPart,
    wholeTiles,
} from "@/supply-chain/idiot";
import { dollars } from "@/supply-chain/idiot/text";

describe("agreement with /bom", () => {
    test("every joint has the index, metal and profit the bill of materials gives", () => {
        expect(JOINTS).toHaveLength(BOM_CASES.length);
        for (const c of BOM_CASES) {
            const joint = JOINTS.find((j) => j.slug === c.slug);
            const root = nodeMetrics(c).get(c.root.id);
            expect(joint?.index).toBeCloseTo(root?.idiot ?? 0, 8);
            expect(joint?.bands.metal).toBeCloseTo(root?.raw ?? 0, 8);
            expect(joint?.price).toBe(c.price);
            const profit = marginCapture(c)
                .tiers.filter((t) => !t.isMaterial)
                .reduce((s, t) => s + t.grossProfit, 0);
            expect(joint?.bands.profit).toBeCloseTo(profit, 8);
        }
    });

    test("part indexes are the /bom node indexes, worst first", () => {
        for (const p of PARTS) {
            const c = BOM_CASES.find((x) => x.slug === p.slug);
            const m = c && nodeMetrics(c).get(p.nodeId);
            expect(p.index).toBe(m?.idiot ?? 0);
        }
        expect(PARTS.map((p) => Math.round(p.index))).toEqual([
            7469, 5159, 2371, 65, 11,
        ]);
    });
});

describe("the split of each price", () => {
    test("bands add up to the price and none is negative", () => {
        for (const j of JOINTS) {
            expect(BANDS.reduce((s, b) => s + j.bands[b], 0)).toBeCloseTo(
                j.price.value,
                6,
            );
            for (const b of BANDS) expect(j.bands[b]).toBeGreaterThanOrEqual(0);
            expect(j.lostRange[0]).toBeLessThanOrEqual(j.bands.lost);
            expect(j.lostRange[1]).toBeGreaterThanOrEqual(j.bands.lost);
        }
    });

    test("metal cut away tops out near $3, as the page says", () => {
        for (const j of JOINTS) expect(j.lostRange[1]).toBeLessThan(3.5);
    });

    test("loss follows the making route; parts without a rate count none", () => {
        const loss = (slug: string, id: string) => {
            const c = BOM_CASES.find((x) => x.slug === slug);
            const node = c && flatten(c.root).find((p) => p.node.id === id)?.node;
            return node && lossOfPart(node);
        };
        expect(loss("harmonic-frameless", "flexspline")).toBe("cup");
        expect(loss("harmonic-frameless", "stator-core")).toBe("stamped");
        expect(loss("harmonic-frameless", "crossed-roller-bearing")).toBe("bearing");
        expect(loss("optimus-linear", "rotor-magnet")).toBe("magnet");
        expect(loss("optimus-linear", "screw-shaft")).toBe("machined");
        expect(loss("unitree-qdd", "housing-shell")).toBe("cast");
        expect(loss("unitree-qdd", "stator-winding")).toBeUndefined();
        expect(loss("xiaomi-cybergear", "sun-gear")).toBeUndefined();
    });
});

describe("comparisons", () => {
    test("the 2004 car motor: metal by hand", () => {
        const magnet =
            0.31 * 8.2 + 0.045 * 50 + 0.02 * 23.93 * 2.20462 + 0.625 * 0.2732 * 2.20462;
        const metal =
            (2.2 / 2.20462) * magnet + 76.6 * 0.2732 + 13.2 * 1.342 + 16.7 * 0.84;
        expect(carMotorMetal()).toBeCloseTo(metal, 6);
        const motor = COMPARED.find((c) => c.id === "car-motor");
        expect(motor?.index).toBeCloseTo(432 / metal, 6);
    });

    test("sorted, and every joint is above every other good", () => {
        const joints = COMPARED.filter((c) => c.joint).map((c) => c.index);
        const others = COMPARED.filter((c) => !c.joint).map((c) => c.index);
        expect(Math.min(...joints)).toBeGreaterThan(Math.max(...others));
        expect(COMPARED.map((c) => c.index)).toEqual(
            COMPARED.map((c) => c.index).sort((a, b) => a - b),
        );
    });

    test("steps rise and cuts fall", () => {
        for (const s of CHAIN_STEPS) {
            expect(s.to).toBeGreaterThan(s.from);
            expect(s.sources.length).toBeGreaterThan(0);
        }
        for (const c of CUTS) expect(c.after).toBeLessThan(c.before);
        expect(cupLostSteelUsd()).toBeGreaterThan(0.1);
        expect(cupLostSteelUsd()).toBeLessThan(1);
    });
});

test("whole tiles keep the total", () => {
    expect(wholeTiles([1.4, 1.4, 1.2], 4)).toEqual([2, 1, 1]);
    expect(wholeTiles([0, 0], 5)).toEqual([0, 0]);
    expect(
        wholeTiles([5.27, 1.64, 333.7, 10.1, 1089.3], 1440).reduce((a, b) => a + b),
    ).toBe(1440);
});

test("dollars and records", () => {
    expect(dollars(5.267, true)).toBe("~$5.27");
    expect(dollars(1440)).toBe("$1,440");
    expect(dollars(9.999)).toBe("$10");
    expect(Object.keys(idiotRecords() as object)).toContain("losses");
});
