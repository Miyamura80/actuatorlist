import { expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { compareSpecs } from "@/catalog/compare";
import { queryActuators } from "@/catalog/query";
import { priceBoard } from "@/prices";
import {
    actuatorBody,
    actuatorSummary,
    actuatorTable,
} from "@/server/agent/catalog-md";
import { llmsFullTxt } from "@/server/agent/llms";

const linear = ACTUATORS.filter((a) => a.category === "linear_actuator");

test("linear actuators carry force and stroke, never torque or rpm", () => {
    expect(linear.length).toBeGreaterThanOrEqual(17);
    expect(new Set(linear.map((a) => a.brand)).size).toBeGreaterThanOrEqual(7);
    expect(linear.filter((a) => a.price_usd !== null).length).toBeGreaterThanOrEqual(7);
    for (const a of linear) {
        expect(a.peak_force_n, a.id).toBeGreaterThan(0);
        // The A2 is a series whose stroke depends on the screw chosen.
        if (a.id !== "ultra-motion-a2") expect(a.stroke_mm, a.id).toBeGreaterThan(0);
        for (const v of [a.peak_torque_nm, a.rated_torque_nm, a.max_speed_rpm])
            expect(v, a.id).toBeNull();
        if (a.rated_force_n != null)
            expect(a.rated_force_n, a.id).toBeLessThanOrEqual(a.peak_force_n ?? 0);
    }
    for (const a of ACTUATORS)
        if (a.category !== "linear_actuator")
            expect(a.peak_force_n, a.id).toBeUndefined();
});

test("a linear actuator's page gives newtons and millimetres", () => {
    const orca = linear.find((a) => a.id === "iris-dynamics-orca-6-48v");
    if (!orca) throw new Error("missing ORCA-6-48V");
    expect(actuatorSummary(orca)).toStartWith("Linear Actuator from Iris Dynamics");
    expect(actuatorSummary(orca)).toContain("Peak force 638 N");
    expect(actuatorBody(orca)).toMatch(/Stroke \| 177\.8 mm/);
    expect(actuatorBody(orca)).not.toContain("Peak torque");
});

test("motors, driver boards and linear actuators are priced apart", () => {
    const rows = (c: string) =>
        priceBoard()
            .types.find((t) => t.category === c)
            ?.rows.map((r) => r.id) ?? [];
    expect(rows("driver_board")).toContain("odrive-s1");
    expect(rows("frameless_driver")).toContain("cubemars-ri80-v2-kv75");
    expect(rows("frameless_driver")).not.toContain("odrive-s1");
    expect(rows("linear_actuator")).toContain("actuonix-l16-100-63-12-p");
});

test("comparing linear actuators shows force in place of torque", () => {
    const labels = (rows: typeof ACTUATORS) => compareSpecs(rows).map((s) => s.label);
    expect(labels(linear.slice(0, 2))).toContain("Stroke");
    expect(labels(linear.slice(0, 2))).not.toContain("Peak torque (catalog)");
    const motor = ACTUATORS.filter((a) => a.peak_torque_nm !== null).slice(0, 1);
    expect(labels([...linear.slice(0, 1), ...motor])).toContain(
        "Peak torque (catalog)",
    );
    expect(labels(motor)).not.toContain("Stroke");
    const unrated = { ...linear[0], peak_force_n: null } as (typeof ACTUATORS)[number];
    expect(labels([unrated])).toContain("Stroke");
});

test("agents get linear figures in every list", () => {
    const head = (list: typeof ACTUATORS) => actuatorTable(list).split("\n")[0];
    expect(head(linear)).toContain("Stroke mm");
    expect(head(linear)).not.toContain("Nm");
    expect(head(ACTUATORS)).toContain("Peak Nm");
    const orca = llmsFullTxt().split("### ORCA-6-48V")[1]?.split("###")[0];
    expect(orca).toContain("stroke: 177.8 mm");
    expect(orca).not.toContain("torque");
    const speed = queryActuators({ sort: "max_speed_mm_s" })[0];
    expect(speed?.id).toBe("iris-dynamics-orca-6-24v");
});
