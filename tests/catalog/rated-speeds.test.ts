import { expect, test } from "bun:test";
import { ACTUATORS } from "../../src/catalog";
import { RATED_SPEED_RPM } from "../../src/server/agent/rated-speeds";
import { sizeAJointSection } from "../../src/server/agent/size-a-joint";

function section(id: string): string {
    const a = ACTUATORS.find((x) => x.id === id);
    if (!a) throw new Error(`missing ${id}`);
    return sizeAJointSection(a) ?? "";
}

test("every rated speed matches the catalog notes and stays within max speed", () => {
    const bad = Object.entries(RATED_SPEED_RPM).filter(([id, rpm]) => {
        const a = ACTUATORS.find((x) => x.id === id);
        if (a?.rated_torque_nm == null || a.max_speed_rpm == null) return true;
        const inNotes = (a.notes ?? "")
            .replace(/(\d),(\d{3})/g, "$1$2")
            .match(/\d+(?:\.\d+)?/g)
            ?.some((n) => Number(n) === rpm);
        return rpm > a.max_speed_rpm || !(inNotes || rpm === a.max_speed_rpm);
    });
    expect(bad).toEqual([]);
});

test("shaft power uses the rated speed", () => {
    const gim = section("steadywin-gim8115-36");
    expect(gim).toContain("t=46.2&n=31.6): **153 W** of shaft power");
    expect(section("cubemars-ak80-9")).toContain("t=9&n=390): **368 W**");
});

test("a part with only a no-load or maximum speed shows no wattage", () => {
    for (const id of [
        "robstride-04",
        "feetech-sts3215",
        "minebeamitsumi-bldc50-frameless",
    ])
        expect(section(id)).toContain("rated; add a speed for its shaft power");
});
