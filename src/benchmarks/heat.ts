// Heat curves (/heat-curves, its markdown twin, the home page highlight): how
// long each torque was held before the thermal limit, read from the `thermal`
// points of the measured runs. Overload times, not temperature readings, and
// nothing here is fitted or filled in. Relative imports only: the browser
// bundle reuses this module.

import { runKey, thermalRuns } from "./index";
import { isRanked } from "./measures";
import type { BenchmarkRun, ThermalPoint } from "./types";

export const HEAT_PATH = "/heat-curves";
export const HEAT_TITLE = "Heat curves";

const newestFirst = (a: BenchmarkRun, b: BenchmarkRun) => b.date.localeCompare(a.date);

// The charted runs: the newest ranked one per actuator.
export function heatRuns(): BenchmarkRun[] {
    const seen = new Set<string>();
    return thermalRuns()
        .filter(isRanked)
        .sort(newestFirst)
        .filter((r) => !seen.has(r.actuatorId) && seen.add(r.actuatorId))
        .sort((a, b) => a.actuatorId.localeCompare(b.actuatorId));
}

// True while every charted run is the maker's own test.
export const allMakerTests = () => heatRuns().every((r) => r.independence === "vendor");

// Runs with heat data kept off the chart.
export function heatLeftOut(): BenchmarkRun[] {
    const shown = new Set(heatRuns().map(runKey));
    return thermalRuns().filter((r) => !shown.has(runKey(r)));
}

// Why a run is off the chart, in one line; its own notes hold the detail.
export function leftOutReason(run: BenchmarkRun): string {
    if (run.otherRevision)
        return `Older hardware: ${run.revision ?? "other revision"}.`;
    // These notes are written for pages that do chart the run.
    return (
        run.notRanked?.replace(/\s*Shown, but not ranked[^.]*\.$/, "") ??
        "A newer run is charted."
    );
}

// Test conditions that the run schema has no field for, taken from each run's
// methodNote (tests/benchmarks/heat.test.ts checks every value against it).
// Null: the source does not say.
export interface HeatConditions {
    speedRpm: number | null;
    // Aluminium plate in mm, or "none" when tested without a heat sink.
    heatSink: string | null;
    windingLimitC: number | null;
    // Points the source gives as "under" the entered time.
    underNm?: readonly number[];
}

const NOT_STATED: HeatConditions = {
    speedRpm: null,
    heatSink: null,
    windingLimitC: null,
};

export const HEAT_CONDITIONS: Readonly<Record<string, HeatConditions>> = {
    "mjbots-qdd100/mjbots-beta3-spec": {
        speedRpm: 0,
        heatSink: "none",
        windingLimitC: null,
        underNm: [16],
    },
    "mjbots-qdd100/mjbots-blog-2020-08": { ...NOT_STATED, underNm: [12.5] },
    "robstride-00/robstride-manual-2026-07": {
        speedRpm: 100,
        heatSink: "90 x 85",
        windingLimitC: 145,
    },
    "robstride-01/robstride-manual-2026-07": {
        speedRpm: 100,
        heatSink: "260 x 280",
        windingLimitC: 135,
    },
    "robstride-02/robstride-manual-2026-07": {
        speedRpm: 100,
        heatSink: "260 x 280",
        windingLimitC: 145,
    },
    "robstride-03/robstride-manual-2026-10": {
        speedRpm: 100,
        heatSink: "215 x 220",
        windingLimitC: 145,
    },
    "robstride-04/robstride-manual-2026-07": {
        speedRpm: 50,
        heatSink: "345 x 345",
        windingLimitC: 145,
    },
    "xiaomi-cybergear/xiaomi-manual-2023": {
        speedRpm: 24,
        heatSink: null,
        windingLimitC: 120,
    },
};

export const conditionsOf = (run: BenchmarkRun): HeatConditions =>
    HEAT_CONDITIONS[runKey(run)] ?? NOT_STATED;

const unlessNull = (v: number | null, unit: string) =>
    v === null ? "not stated" : `${v} ${unit}`;

// Every condition as a label and its value in words.
export function conditionRows(run: BenchmarkRun): [string, string][] {
    const c = conditionsOf(run);
    const sink = c.heatSink;
    return [
        ["Speed", c.speedRpm === 0 ? "standing still" : unlessNull(c.speedRpm, "rpm")],
        [
            "Heat sink",
            sink === null
                ? "not stated"
                : sink === "none"
                  ? "none"
                  : `${sink} mm aluminium`,
        ],
        ["Room", unlessNull(run.rig.ambientC, "°C")],
        ["Winding limit", unlessNull(c.windingLimitC, "°C")],
        ["Supply", unlessNull(run.rig.busV, "V")],
    ];
}

// "3 s", "1 min 11 s", "41 min 40 s".
export function holdTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return (
        [h ? `${h} h` : "", m ? `${m} min` : "", s ? `${s} s` : ""]
            .filter(Boolean)
            .join(" ") || "0 s"
    );
}

// How long one point lasted: "for 3 s", "for under 1 s", or that it never
// reached the limit.
export function heldFor(run: BenchmarkRun, p: ThermalPoint): string {
    if (p.tToLimitS === null) return "without reaching its heat limit";
    const under = conditionsOf(run).underNm?.includes(p.torqueNm) ? "under " : "";
    return `for ${under}${holdTime(p.tToLimitS)}`;
}

export interface HeatHighlight {
    run: BenchmarkRun;
    // "120 N·m for 3 s" and "40 N·m without reaching its heat limit".
    top: string;
    held: string;
}

// The home page example: the charted run with the most points, so it is picked
// for its detail and not for its result. Undefined unless its top torque hit
// the limit and its lowest never did.
export function heatHighlight(
    runs: readonly BenchmarkRun[] = heatRuns(),
): HeatHighlight | undefined {
    const run = [...runs].sort(
        (a, b) => (b.thermal?.length ?? 0) - (a.thermal?.length ?? 0),
    )[0];
    const top = run?.thermal?.[0];
    const held = run?.thermal?.find((p) => p.tToLimitS === null);
    if (!run || !top || !held || top.tToLimitS === null) return undefined;
    const text = (p: ThermalPoint) => `${p.torqueNm} N·m ${heldFor(run, p)}`;
    return { run, top: text(top), held: text(held) };
}
