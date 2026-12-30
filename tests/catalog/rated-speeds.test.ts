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
        if (a?.rated_torque_nm == null) return true;
        const max = a.max_speed_rpm;
        const ratio = Number.parseFloat(a.gear_ratio ?? "1");
        const inNotes = (a.notes ?? "")
            .replace(/(\d),(\d{3})/g, "$1$2")
            .match(/\d+(?:\.\d+)?/g)
            // Some makers give the rated speed at the gearbox input.
            ?.some(
                (n) =>
                    Number(n) === rpm || Number((Number(n) / ratio).toFixed(1)) === rpm,
            );
        return (max != null && rpm > max) || !(inNotes || rpm === max);
    });
    expect(bad).toEqual([]);
});

test("shaft power uses the rated speed", () => {
    const gim = section("steadywin-gim8115-36");
    expect(gim).toContain("t=46.2&n=31.6): **153 W** of shaft power");
    expect(section("cubemars-ak80-9")).toContain("t=9&n=390): **368 W**");
    expect(section("mabuchi-ia-ib-c5bza")).toContain("t=1.3&n=4800): **653 W**");
    // No maximum speed in the catalog, and a speed given at the gearbox input.
    expect(section("robstride-03")).toContain("t=20&n=100): **209 W**");
    expect(section("tc-drive-tchl-17x")).toContain("t=29&n=19.8): **60.1 W**");
});

test("a part with only a no-load or maximum speed shows no wattage", () => {
    for (const id of [
        "robstride-04",
        "feetech-sts3215",
        "minebeamitsumi-bldc50-frameless",
    ])
        expect(section(id)).toContain("rated; add a speed for its shaft power");
});
