import { expect, test } from "bun:test";
import { pageKeyOf } from "@/page-routes";
import { pageChunkTags } from "@/server/agent/html/page-chunks";
import { allPages } from "@/server/agent/pages";

test("every page the app shows has its own code to load, and only those do", () => {
    const wrong = allPages()
        .filter((p) => (p.kind === "spa") !== (pageKeyOf(p.path) !== null))
        .map((p) => `${p.kind} ${p.path}`);
    expect(wrong).toEqual([]);
});

test("pages with a segment of their own share one module", () => {
    expect(pageKeyOf("/actuators/anything")).toBe("actuator");
    expect(pageKeyOf("/metals/china")).toBe("metalRegion");
    expect(pageKeyOf("/japan")).toBe("country");
    // Markdown twins and deeper paths are not pages of the app.
    expect(pageKeyOf("/actuators/anything.md")).toBeNull();
    expect(pageKeyOf("/actuators/a/b")).toBeNull();
    expect(pageKeyOf("/nowhere")).toBeNull();
});

test("a page's own code is preloaded with it, and only its own", async () => {
    const built = Promise.resolve({
        people: {
            js: ["/assets/shared-1.js", "/assets/People-1.js"],
            css: ["/assets/People-1.css"],
        },
        prices: { js: ["/assets/Prices-1.js"], css: [] },
    });
    expect(await pageChunkTags("/people", built)).toBe(
        '<link rel="stylesheet" crossorigin href="/assets/People-1.css">' +
            '<link rel="modulepreload" crossorigin href="/assets/shared-1.js">' +
            '<link rel="modulepreload" crossorigin href="/assets/People-1.js">',
    );
    expect(await pageChunkTags("/about", built)).toBe("");
    // A build without the list, or without this page, adds nothing.
    expect(await pageChunkTags("/robots", built)).toBe("");
});
