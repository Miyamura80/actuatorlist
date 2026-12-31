import { describe, expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { HUMANOIDS } from "@/humanoids";
import {
    AI_ROBOTS,
    ARM_FORECASTS,
    ARM_RACE,
    CROSS_CHECK,
    DEFAULT_HUMANOIDS,
    FACTORY,
    FACTORY_PRICE,
    FACTS,
    FLOW_VIEWS,
    HUMANOID_ACTUATOR_CHART,
    HUMANOID_DESIGNS,
    HUMANOID_GROWTH,
    HUMANOID_JOINTS,
    HUMANOID_MIX,
    HUMANOID_POINTS,
    HUMANOID_SHIPMENT_CHART,
    HUMANOID_STOPS,
    HUMANOID_YEAR_ON_YEAR,
    INSTALLS,
    MARKET_CHARTS,
    MARKET_SPLITS,
    MIDDLE_VIEW,
    OVERTAKE,
    QUADRUPED_YEAR_ON_YEAR,
    armRange,
    armShareNeeded,
    armsAhead,
    armsTotal,
    bottomUp,
    dollarTotal,
    exactCount,
    exactUsd,
    formatCount,
    formatTimes,
    formatUsd,
    humanoidTotal,
    jointFlows,
    jointTotal,
    jointsPerRobot,
    missingRobots,
    roughUsd,
    scenario,
    unitsIn,
    unpricedRobots,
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
        expect(CROSS_CHECK.low).toBe(136_000 * 8_670);
        expect(CROSS_CHECK.high).toBe(1_200_000 * 8_670);
    });
});

describe("/market humanoid growth", () => {
    test("the newest counted step is the same half of two years from one publisher", () => {
        const g = HUMANOID_YEAR_ON_YEAR;
        expect([g.from, g.to, g.years, g.projected]).toEqual([
            "H1 2025",
            "H1 2026",
            1,
            false,
        ]);
        expect([g.before, g.after]).toEqual([5_100, 19_100]);
        expect(g.sources).toEqual(["sag-humanoid-2026"]);
        expect(formatTimes(g.times)).toBe("3.7");
        expect(HUMANOID_GROWTH.filter((s) => !s.projected).map((s) => s.id)).toEqual([
            g.id,
            "omdia-2024-2025",
        ]);
        const dogs = QUADRUPED_YEAR_ON_YEAR;
        expect([dogs.before, dogs.after, dogs.projected]).toEqual([
            14_800,
            26_000,
            false,
        ]);
        expect(dogs.sources).toEqual(["sag-quadruped-2026"]);
    });

    test("every other step joins two points of one series, full year to full year", () => {
        for (const g of HUMANOID_GROWTH.slice(1)) {
            const s = HUMANOID_SHIPMENT_CHART.series.find(
                (x) => x.label === g.publisher,
            );
            const valueIn = (year: string) =>
                s?.points.find((p) => String(p.year) === year)?.value;
            expect(valueIn(g.from)).toBe(g.before);
            expect(valueIn(g.to)).toBe(g.after);
            expect(g.sources).toEqual(s?.sources ?? []);
            expect(g.timesPerYear ** g.years).toBeCloseTo(g.times);
        }
        // Bank of America has one point: no growth.
        expect([...new Set(HUMANOID_GROWTH.map((g) => g.publisher))]).toEqual([
            "Smart Analytics Global",
            "Omdia",
            "IDC",
            "Goldman Sachs",
            "Yole Group",
        ]);
    });

    test("no half-year or installed count is on the yearly chart", () => {
        const drawn = HUMANOID_SHIPMENT_CHART.series.flatMap((s) =>
            s.points.map((p) => p.value),
        );
        for (const f of [
            FACTS.humanoidsFirstHalf2025,
            FACTS.humanoidsFirstHalf2026,
            FACTS.humanoidsInstalled2025,
        ])
            expect(drawn).not.toContain(f.value);
    });
});

test("every robot arm is followed, transport robots are not", () => {
    expect([...AI_ROBOTS]).toEqual(["humanoid", "quadruped", "cobot", "arm"]);
});

describe("/market arms against humanoids", () => {
    test("cobots grow from IFR's count at the published rate, inside the arms total", () => {
        for (const v of ARM_RACE) {
            const cobots = v.inputs.find((i) => i.robot === "cobot");
            expect(cobots?.units).toBe(Math.round(66_000 * 1.173 ** 5));
            expect(cobots?.sources).toContain("interact-cobots-2026");
        }
    });

    test("the middle view uses the middle forecast of arms and of humanoids", () => {
        const units = (r: string) =>
            MIDDLE_VIEW.inputs.find((i) => i.robot === r)?.units ?? 0;
        expect(ARM_FORECASTS.map((f) => f.units)).toEqual([649_000, 761_303, 806_000]);
        expect(units("arm") + units("cobot")).toBe(761_303);
        expect(units("humanoid")).toBe(750_000);
        // IFR's row matches the arms every other forecast view uses.
        for (const metric of ["usd", "joints"] as const)
            expect(armRange(metric).at(-1)?.amount).toBeCloseTo(
                armsTotal(ARM_RACE[0] as (typeof ARM_RACE)[number], metric),
                0,
            );
    });

    test("the arms are the same in every forecast, and the needed share makes them level", () => {
        expect(ARM_RACE.map((v) => v.publisher)).toEqual([
            "Yole Group",
            "Smart Analytics Global",
            "IDC",
            "Goldman Sachs",
            "Bank of America",
        ]);
        for (const metric of ["usd", "joints"] as const) {
            const arms = ARM_RACE.map((v) => armsTotal(v, metric));
            for (const [i, v] of ARM_RACE.entries()) {
                expect(arms[i]).toBeCloseTo(arms[0] as number, 2);
                expect((arms[i] as number) * armShareNeeded(v, metric)).toBeCloseTo(
                    humanoidTotal(v, metric),
                    2,
                );
            }
        }
        expect([armsAhead("usd"), armsAhead("joints")]).toEqual([3, 1]);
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
            expect(units).toBe(v.year === 2025 ? INSTALLS.now : INSTALLS.later);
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
        expect(cites(1, "arm")).toContain("ifr-industrial-2026");
        expect(cites(4, "arm")).toContain("ifr-industrial-2026");
        expect(cites(0, "cobot")).not.toContain("interact-cobots-2026");
        expect(cites(0, "humanoid")).toContain("ifr-service-2026");
    });
});

describe("/market bottom-up sum", () => {
    const body = (h: (typeof HUMANOIDS)[number]) =>
        h.joints.filter((j) => !j.canonical.endsWith("-hand"));
    const total = (joints: readonly { count: number }[]) =>
        joints.reduce((s, j) => s + j.count, 0);
    const whole = HUMANOIDS.filter((h) => h.bodyGap === null);
    const counts = whole.map((h) => total(body(h)));

    test("hands are in neither the count, the drive mix nor the dollars", () => {
        // Hydraulic and tendon drives: the ones that hands lean on most.
        const share = whole.reduce((s, h) => {
            const drives = body(h).filter((j) =>
                ["hydraulic", "tendon"].includes(j.actuatorType),
            );
            return s + total(drives) / total(body(h)) / whole.length;
        }, 0);
        expect(HUMANOID_MIX.tendon ?? 0).toBeCloseTo(share);
        const flow = jointFlows(scenario(1_000_000)).find(
            (f) => f.robot === "humanoid" && f.joint === "tendon",
        );
        expect(flow?.usd ?? 0).toBeCloseTo(
            1_000_000 * CROSS_CHECK.perRobot * share,
            -4,
        );
        expect(HUMANOID_DESIGNS.withHands).toBeGreaterThan(0);
    });

    test("today's designs come from the humanoid map", () => {
        expect(HUMANOID_DESIGNS.robots).toBe(whole.length);
        expect(HUMANOID_DESIGNS.low).toBe(Math.min(...counts));
        expect(HUMANOID_DESIGNS.high).toBe(Math.max(...counts));
        const half = counts.length / 2;
        const upTo = counts.filter((n) => n <= HUMANOID_JOINTS).length;
        const from = counts.filter((n) => n >= HUMANOID_JOINTS).length;
        expect(Math.min(upTo, from)).toBeGreaterThanOrEqual(half);
        expect(HUMANOID_DESIGNS.withHands).toBeLessThan(HUMANOIDS.length);
    });

    test("a partly mapped body cannot set the spread, the median or the mix", () => {
        const left = HUMANOID_DESIGNS.leftOut.map((r) => r.id);
        expect(left).toContain("sanctuary-phoenix");
        expect(left).toContain("walden-robotics");
        expect(left.length + HUMANOID_DESIGNS.robots).toBe(HUMANOIDS.length);
        // Published DOF above the mapped count needs a reason other than a body gap.
        const explained: Record<string, string> = {
            "tesla-optimus": "two 11-DOF hands on 6 mapped motors each",
            "ubtech-walker-s2": "two 11-DOF hands on 6 mapped motors each",
            "fourier-gr2": "hands not mapped",
            "agibot-x1": "the guide lists 29 motors for 34 DOF",
            "ai2-alphabot-2": "two drive wheels",
        };
        for (const h of whole) {
            const legs = h.joints.some((j) => j.canonical.endsWith("-hip-pitch"));
            const wheels = /wheel/i.test(h.notCounted ?? "");
            expect([h.id, legs || wheels]).toEqual([h.id, true]);
            if ((h.dof ?? 0) > total(h.joints)) expect(explained).toHaveProperty(h.id);
        }
    });

    test("the hands note tells published counts from our assumptions", () => {
        const hands = (basis: string) =>
            HUMANOIDS.filter((h) => h.handCount === basis).map(
                (h) => total(h.joints) - total(body(h)),
            );
        for (const h of HUMANOIDS) {
            const mapped = total(h.joints) > total(body(h));
            expect([h.id, h.handCount !== undefined]).toEqual([h.id, mapped]);
        }
        for (const id of ["1x-neo", "sanctuary-phoenix", "walden-robotics"])
            expect(HUMANOIDS.find((h) => h.id === id)?.handCount).toBe("assumed");
        const [listed, assumed] = [hands("published"), hands("assumed")];
        expect(HUMANOID_DESIGNS.withHands).toBe(listed.length);
        const note = HUMANOID_DESIGNS.handsNote;
        expect(note).toContain(`Only ${listed.length} of the ${HUMANOIDS.length} have`);
        expect(note).toContain(
            `${Math.min(...listed)} to ${Math.max(...listed)} a robot`,
        );
        expect(note).toContain(`${assumed.length} more we assume`);
        expect(note).toContain(`up to ${Math.max(...assumed)}.`);
    });

    test("actuators and dollars are the count times the per-robot figures", () => {
        for (const n of [13_000, DEFAULT_HUMANOIDS, 1_000_000]) {
            const b = bottomUp(n);
            expect(b.actuators).toBe(Math.round(n * HUMANOID_JOINTS));
            expect(b.usd).toBeCloseTo(n * CROSS_CHECK.perRobot, -3);
            expect(b.low).toBeLessThan(b.actuators);
            expect(b.high).toBeGreaterThan(b.actuators);
            expect(b.timesFactory).toBeCloseTo(b.actuators / FACTORY.actuators);
        }
        expect(FACTORY.actuators).toBe(INSTALLS.now * 6);
        expect(bottomUp(DEFAULT_HUMANOIDS).usd).toBeCloseTo(CROSS_CHECK.low, -3);
    });

    test("humanoids level with factory robots at the marked counts", () => {
        expect(bottomUp(Math.round(OVERTAKE.joints)).timesFactory).toBeCloseTo(1, 3);
        expect(bottomUp(Math.round(OVERTAKE.usd)).timesFactoryUsd).toBeCloseTo(1, 3);
    });

    test("the slider rises evenly and stops on every published count", () => {
        for (const p of HUMANOID_POINTS) expect(HUMANOID_STOPS).toContain(p.humanoids);
        expect(HUMANOID_STOPS).toContain(DEFAULT_HUMANOIDS);
        expect(HUMANOID_STOPS).toContain(1_000_000);
        for (const [i, s] of HUMANOID_STOPS.entries())
            if (i) expect(s).toBeGreaterThan(HUMANOID_STOPS[i - 1] as number);
    });

    test("at 2025's count the sum is the 2025 view", () => {
        const today = FLOW_VIEWS[0] as (typeof FLOW_VIEWS)[number];
        expect(jointFlows(scenario(unitsIn("omdia", 2025)))).toEqual(jointFlows(today));
    });
});

describe("/market dollars", () => {
    test("factory joints take the rounded median of our strain-wave list prices", () => {
        const listed = ACTUATORS.filter(
            (a) => a.category === "harmonic_precision" && a.price_usd,
        );
        expect((FACTORY_PRICE.usd as number) % 100).toBe(0);
        expect(FACTORY_PRICE.note).toContain(`${listed.length} list prices`);
        for (const a of listed)
            expect(
                Math.abs((a.price_usd as number) / (FACTORY_PRICE.usd as number) - 1),
            ).toBeLessThan(0.5);
    });

    test("a robot without a price is never $0, and the total leaves it out", () => {
        const today = FLOW_VIEWS[0] as (typeof FLOW_VIEWS)[number];
        expect(unpricedRobots(today)).toEqual(["mobile", "quadruped"]);
        for (const r of unpricedRobots(today)) {
            expect(dollarTotal(today, r)).toBeNull();
            expect(jointTotal(today, r)).toBeGreaterThan(0);
        }
        const priced = (["arm", "cobot", "humanoid"] as const).map(
            (r) => dollarTotal(today, r) as number,
        );
        expect(dollarTotal(today)).toBeCloseTo(
            priced.reduce((s, v) => s + v, 0),
            2,
        );
        for (const v of FLOW_VIEWS.slice(1))
            expect(missingRobots(v)).toEqual(["mobile"]);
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
    expect(roughUsd(5_180_488_800)).toBe("$5.2B");
    expect(roughUsd(112_710_000)).toBe("$110M");
    expect(formatTimes(3.522)).toBe("3.5");
    expect(formatTimes(0.8554)).toBe("0.86");
});
