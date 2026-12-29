import { describe, expect, test } from "bun:test";
import {
    CROSS_CHECK,
    FACTS,
    FLOW_VIEWS,
    HUMANOID_ACTUATOR_CHART,
    HUMANOID_MIX,
    INSTALLS,
    MARKET_CHARTS,
    MARKET_SPLITS,
    exactCount,
    exactUsd,
    formatCount,
    formatUsd,
    jointFlows,
    jointTotal,
    jointsPerRobot,
} from "@/market";
import { marketCitations, marketLicenceErrors } from "@/market/licence";

describe("/market data", () => {
    test("the citation and licence audit passes", () => {
        expect(marketLicenceErrors()).toEqual([]);
    });

    test("each chart has one unit, and years ascend within a series", () => {
        for (const c of MARKET_CHARTS)
            for (const s of c.series) {
                expect(s.unit).toBe(c.unit);
                expect(s.scope.length).toBeGreaterThan(0);
                const years = s.points.map((p) => p.year);
                expect(years).toEqual([...new Set(years)].sort((a, b) => a - b));
            }
    });

    test("our own series is marked and adds no citation record", () => {
        const own = HUMANOID_ACTUATOR_CHART.series.filter((s) => s.own);
        expect(own.map((s) => s.scope)).toEqual([
            expect.stringContaining("Our estimate"),
        ]);
        expect(marketCitations().some(([w]) => w.includes("/own@"))).toBe(false);
        expect(CROSS_CHECK.perRobot).toBeCloseTo(17_000 * 0.51);
        expect(CROSS_CHECK.low).toBe(500_000 * 8_670);
        expect(CROSS_CHECK.high).toBe(1_200_000 * 8_670);
    });
});

describe("/market joint estimate", () => {
    test("the humanoid joint mix sums to one", () => {
        const sum = Object.values(HUMANOID_MIX).reduce((s, v) => s + v, 0);
        expect(sum).toBeCloseTo(1);
    });

    test("arms and cobots add back up to the IFR count", () => {
        for (const v of FLOW_VIEWS) {
            const factory = v.inputs.filter((i) => ["arm", "cobot"].includes(i.robot));
            const units = factory.reduce((s, i) => s + i.units, 0);
            expect(units).toBe(v.id === "today" ? INSTALLS.now : INSTALLS.later);
            for (const i of factory) expect(jointsPerRobot(i)).toBe(6);
        }
    });

    test("the total is units times joints", () => {
        for (const v of FLOW_VIEWS) {
            const byHand = v.inputs.reduce(
                (s, i) => s + i.units * jointsPerRobot(i),
                0,
            );
            expect(jointTotal(v)).toBeCloseTo(byHand, 3);
        }
    });
});

describe("/market joint flows", () => {
    test("drives are whole joints that add up to each robot", () => {
        for (const v of FLOW_VIEWS) {
            const flows = jointFlows(v);
            for (const f of flows) expect(Number.isInteger(f.joints)).toBe(true);
            for (const i of v.inputs)
                expect(
                    flows
                        .filter((f) => f.robot === i.robot)
                        .reduce((s, f) => s + f.joints, 0),
                ).toBe(Math.round(i.units * jointsPerRobot(i)));
        }
    });

    test("each row cites what its units rest on", () => {
        const cites = (view: number, robot: string) =>
            FLOW_VIEWS[view]?.inputs.find((i) => i.robot === robot)?.sources;
        expect(cites(1, "cobot")).toContain("ifr-industrial-2026");
        expect(cites(2, "cobot")).toContain("ifr-industrial-2026");
        expect(cites(0, "humanoid")).toContain("ifr-service-2026");
    });
});

describe("/market splits", () => {
    test("the region and industry tiles add up to the world total", () => {
        for (const id of ["regions", "industries"]) {
            const tiles = MARKET_SPLITS.find((s) => s.id === id)?.tiles ?? [];
            expect(tiles.reduce((s, t) => s + t.value, 0)).toBe(INSTALLS.now);
            for (const t of tiles) expect(t.value).toBeGreaterThan(0);
        }
        expect(FACTS.china2025.value).toBeLessThan(FACTS.asia2025.value);
    });
});

test("figures shorten to a readable size", () => {
    expect(formatUsd(62.85e9)).toBe("$62.9B");
    expect(formatUsd(290e6)).toBe("$290M");
    expect(formatCount(603_307)).toBe("603k");
    expect(formatCount(1_200_000)).toBe("1.2M");
    expect(formatCount(0)).toBe("0");
    expect(exactUsd(16.97e9)).toBe("$16.97B");
    expect(exactUsd(68.9184e9)).toBe("$68.9184B");
    expect(exactUsd(396.4e6)).toBe("$396.4M");
    expect(exactCount(603_307)).toBe("603,307");
});
