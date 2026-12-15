import { describe, expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { MODEL_SELECTION_PAGES } from "@/catalog/comparison-registry";
import { comparisonHub } from "@/server/agent/comparison-hub";
import { get } from "./agent-helpers";

describe("comparison hub selection links", () => {
    test("every linked model has selection notes on its product page", async () => {
        for (const { id } of MODEL_SELECTION_PAGES) {
            const page = await (await get(`/actuators/${id}.md`)).text();
            expect(page).toContain("## Selection notes");
        }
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
