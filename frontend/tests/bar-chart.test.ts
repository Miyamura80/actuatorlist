// Rotated bar names hang left of their bar, so long names on the first bars
// used to run past the SVG's left edge and get clipped. These pin the layout.
import { describe, expect, test } from "bun:test";
import { barLabel, barLayout, markOffsets } from "../src/components/BarChart";

describe("BarChart label layout", () => {
    test("short names keep the minimum padding", () => {
        expect(barLayout(["A", "B", "C"]).padL).toBe(8);
    });

    test("a long first name widens the left padding", () => {
        const short = barLayout(["RS04", "RS03"]);
        const long = barLayout(["RV-42N (RV-N cycloidal reducer)", "RS03"]);
        expect(long.padL).toBeGreaterThan(short.padL);
        expect(long.labelH).toBeGreaterThan(short.labelH);
    });

    test("the label band grows by exactly what logos and flags push the names down", () => {
        const names = ["RobStride 04", "RMD-X8-120"];
        const plain = markOffsets(false, true);
        const logo = markOffsets(true, false);
        const both = markOffsets(true, true);
        expect(logo.nameY).toBeGreaterThan(plain.nameY);
        expect(both.nameY).toBeGreaterThan(both.flagY);
        expect(both.nameY).toBeGreaterThan(logo.nameY);
        for (const m of [logo, both]) {
            expect(barLayout(names, m.nameY).labelH - barLayout(names).labelH).toBe(m.nameY - plain.nameY);
        }
    });

    test("long names are truncated with an ellipsis", () => {
        const label = barLabel("LPA-20 (Low Profile Rotary Actuator)");
        expect(label.length).toBeLessThanOrEqual(24);
        expect(label.endsWith("…")).toBe(true);
        expect(barLabel("RobStride 04")).toBe("RobStride 04");
    });
});
