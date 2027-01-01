import { expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { compareSpecs } from "@/catalog/compare";
import { priceBoard } from "@/prices";
import { actuatorBody, actuatorSummary } from "@/server/agent/catalog-md";

const linear = ACTUATORS.filter((a) => a.category === "linear_actuator");

test("linear actuators carry force and stroke, never torque or rpm", () => {
    expect(linear.length).toBeGreaterThan(10);
    for (const a of linear) {
        expect(a.peak_force_n, a.id).toBeGreaterThan(0);
        expect(a.stroke_mm, a.id).toBeGreaterThan(0);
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
    expect(actuatorBody(orca)).toContain("Stroke");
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
});
