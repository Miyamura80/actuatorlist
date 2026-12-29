import { expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { APPLICATION_GROUPS, applicationsOf } from "@/catalog/applications";

test("every actuator lands in at least one known application", () => {
    const keys = new Set(APPLICATION_GROUPS.map((g) => g.key));
    for (const a of ACTUATORS) {
        const found = applicationsOf(a);
        expect(found.length).toBeGreaterThan(0);
        expect(found.every((k) => keys.has(k))).toBe(true);
    }
});

test("generic robot_arm tags fall back to the hobby bucket instead of matching everything", () => {
    expect(applicationsOf({ use_cases: ["robot_arm"] })).toEqual(["hobby"]);
    expect(
        applicationsOf({ use_cases: ["robot_arm", "quadruped_leg", "cobot"] }),
    ).toEqual(["legged", "arms"]);
});
