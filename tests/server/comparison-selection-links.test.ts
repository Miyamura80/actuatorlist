import { describe, expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { MODEL_SELECTION_PAGES } from "@/catalog/comparison-registry";
import { comparisonHub } from "@/server/agent/comparison-hub";
import { productSelectionNotes } from "@/server/agent/product-content";

describe("comparison hub selection links", () => {
    test("every linked model has selection notes on its product page", () => {
        for (const { id } of MODEL_SELECTION_PAGES)
            expect(productSelectionNotes[id]).toBeString();
    });

    test("html and markdown hubs link each selection page", () => {
        for (const format of ["html", "md"] as const) {
            const hub = comparisonHub(format);
            for (const { id } of MODEL_SELECTION_PAGES)
                expect(hub).toContain(`/actuators/${id}`);
        }
    });

    test("a catalog subset without those models omits the links", () => {
        const ids = new Set(MODEL_SELECTION_PAGES.map(({ id }) => id));
        const subset = ACTUATORS.filter((a) => !ids.has(a.id));
        for (const format of ["html", "md"] as const)
            expect(comparisonHub(format, subset)).not.toContain(
                "Model selection notes",
            );
    });
});
