import { expect, test } from "bun:test";
import { ACTUATORS } from "../../src/catalog";
import { canonicalBrand } from "../../src/catalog/brands";
import { queryActuators } from "../../src/catalog/query";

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
