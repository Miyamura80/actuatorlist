import { expect, test } from "bun:test";
import { ACTUATORS } from "../../src/catalog";
import { canonicalBrand } from "../../src/catalog/brands";
import { queryActuators } from "../../src/catalog/query";
import { sizeAJointSection } from "../../src/server/agent/size-a-joint";

// "Unitree" and "Unitree Robotics" once split one maker's parts in two.
test("every maker is spelled one way across the catalog", () => {
    const spellings = new Map<string, Set<string>>();
    for (const { brand } of ACTUATORS) {
        const maker = canonicalBrand(brand);
        spellings.set(maker, (spellings.get(maker) ?? new Set()).add(brand));
    }
    const split = [...spellings.values()].filter((s) => s.size > 1).map((s) => [...s]);
    expect(split).toEqual([]);
});

test("brand filters saved under a retired name still find the maker's parts", () => {
    const ids = (brand: string) => queryActuators({ brand }).map((a) => a.id);
    expect(ids("Unitree Robotics")).toEqual(ids("Unitree"));
    expect(ids("Harmonic Drive LLC")).toEqual(ids("Harmonic Drive"));
    expect(ids("Harmonic Drive (Harmonic Drive SE / LLC)")).toEqual(
        ids("Harmonic Drive"),
    );
    expect(ids("Unitree")).toContain("unitree-m107");
});

test("a maximum speed listed apart from rated torque makes no shaft power", () => {
    const gim = ACTUATORS.find((a) => a.id === "steadywin-gim8115-36");
    if (!gim) throw new Error("missing steadywin-gim8115-36");
    const section = sizeAJointSection(gim) ?? "";
    expect(section).toContain("**46.2 N·m** rated; add a speed");
    expect(section).not.toContain(" W** of shaft power");
});
