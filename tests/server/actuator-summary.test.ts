import { expect, test } from "bun:test";
import { ACTUATORS, getActuator } from "@/catalog";
import { actuatorSummary } from "@/server/agent/catalog-md";

const summary = (id: string) => {
    const a = getActuator(id);
    if (!a) throw new Error(`No actuator ${id}`);
    return actuatorSummary(a);
};

test("preview text leaves out figures nobody published", () => {
    for (const a of ACTUATORS) expect(actuatorSummary(a)).not.toContain("n/a");
});

test("driver boards are not described as actuators", () => {
    expect(summary("odrive-s1")).toBe(
        "Motor controller from ODrive Robotics (United States). It drives a separate motor, so it has no torque rating. Supply 12-50 V, peak current 120 A, CAN-FD, CAN, USB, UART, price $149.",
    );
    // A frameless motor shares their category but is a motor.
    expect(summary("allied-motion-megaflux-mf0127")).toStartWith(
        "Frameless + Driver actuator",
    );
});
