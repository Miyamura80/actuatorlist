import { describe, expect, test } from "bun:test";
import { isRanked, runKey, thermalRuns } from "@/benchmarks";
import {
    HEAT_CONDITIONS,
    allMakerTests,
    conditionsOf,
    heatHighlight,
    heatLeftOut,
    heatRuns,
    heldFor,
    holdTime,
    leftOutReason,
} from "@/benchmarks/heat";

describe("heat curves", () => {
    test("chart one ranked run per actuator; the rest are left out with a reason", () => {
        const shown = heatRuns();
        expect(shown.every(isRanked)).toBe(true);
        expect(new Set(shown.map((r) => r.actuatorId)).size).toBe(shown.length);
        const out = heatLeftOut();
        expect([...shown, ...out].map(runKey).sort()).toEqual(
            thermalRuns().map(runKey).sort(),
        );
        expect(out.map(runKey)).toEqual([
            "mjbots-qdd100/mjbots-blog-2020-08",
            "robstride-01/robstride-manual-2026-07",
        ]);
        const [older, copied] = out.map(leftOutReason);
        expect(older).toContain("Older hardware");
        expect(copied).toContain("match the RS02 manual entry for entry");
        expect(copied).not.toContain("Shown");
        expect(allMakerTests()).toBe(shown.every((r) => r.independence === "vendor"));
    });

    // The restated conditions must say what each run's own notes say.
    test("every run with heat data has its conditions restated", () => {
        expect(Object.keys(HEAT_CONDITIONS).sort()).toEqual(
            thermalRuns().map(runKey).sort(),
        );
    });

    for (const run of thermalRuns()) {
        const c = conditionsOf(run);
        // Notes that also describe a T-N curve start on the heat test here.
        const full = run.methodNote ?? "";
        const note = full.slice(Math.max(0, full.indexOf("Overload times")));
        const points = run.thermal ?? [];

        test(`${runKey(run)}: speed and heat sink match its method note`, () => {
            const speed =
                /at (zero|\d+)(?: rpm| speed)/.exec(note)?.[1]?.replace("zero", "0") ??
                null;
            expect(c.speedRpm === null ? null : String(c.speedRpm)).toBe(speed);
            const plate = /on a (\d+ x \d+) mm aluminium plate/.exec(note)?.[1];
            const bare = note.includes("no airflow or heat sink") ? "none" : null;
            expect(c.heatSink).toBe(plate ?? bare);
        });

        test(`${runKey(run)}: winding limit and "under" times match its note`, () => {
            const limit = /(\d+) °C winding limit/.exec(note)?.[1] ?? null;
            expect(c.windingLimitC === null ? null : String(c.windingLimitC)).toBe(
                limit,
            );
            const rises = points.flatMap((p) => p.windingRiseC ?? []);
            for (const rise of rises)
                expect(rise + (run.rig.ambientC ?? 0)).toBe(c.windingLimitC ?? 0);
            const under = /as under (\d+) s/.exec(note)?.[1];
            expect(
                points
                    .filter((p) => c.underNm?.includes(p.torqueNm))
                    .map((p) => String(p.tToLimitS)),
            ).toEqual(under ? [under] : []);
        });
    }

    test("times read in words, with the source's own bound", () => {
        expect(holdTime(3)).toBe("3 s");
        expect(holdTime(60)).toBe("1 min");
        expect(holdTime(2500)).toBe("41 min 40 s");
        expect(holdTime(3600)).toBe("1 h");
        const mj = heatRuns().find((r) => r.actuatorId === "mjbots-qdd100");
        const [first, second] = mj?.thermal ?? [];
        if (!mj || !first || !second) throw new Error("no qdd100 curve");
        expect(heldFor(mj, first)).toBe("for under 1 s");
        expect(heldFor(mj, second)).toBe("for 1 min");
    });

    test("the home page example is read from the data", () => {
        const best = heatHighlight();
        if (!best) throw new Error("no highlight");
        const points = best.run.thermal ?? [];
        expect(heatRuns()).toContain(best.run);
        expect(points.length).toBe(
            Math.max(...heatRuns().map((r) => r.thermal?.length ?? 0)),
        );
        const held = points.find((p) => p.tToLimitS === null);
        expect(best.top).toBe(
            `${points[0]?.torqueNm} N·m for ${holdTime(points[0]?.tToLimitS ?? 0)}`,
        );
        expect(best.held).toBe(`${held?.torqueNm} N·m without reaching its heat limit`);
        expect(heatHighlight([])).toBeUndefined();
        const cut = { ...best.run, thermal: points.filter((p) => p !== held) };
        expect(heatHighlight([cut])).toBeUndefined();
    });
});
