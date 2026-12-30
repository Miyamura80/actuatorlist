import { expect, test } from "bun:test";
import { readFocus } from "../src/pages/sdk/state";

test("a dimension opens only with the brand it belongs to", () => {
    expect(readFocus("#brand=robotis&dim=ros")).toMatchObject({ brand: "robotis" });
    expect(readFocus("#brand=robotis")).toEqual({ brand: "robotis", dim: null });
    expect(readFocus("#brand=robotis&dim=nope")).toEqual({ brand: "robotis", dim: null });
    expect(readFocus("#dim=ros")).toBeNull();
    expect(readFocus("")).toBeNull();
});
