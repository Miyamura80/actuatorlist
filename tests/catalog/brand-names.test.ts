import { expect, test } from "bun:test";
import { ACTUATORS } from "../../src/catalog";
import { canonicalBrand } from "../../src/catalog/brands";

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
