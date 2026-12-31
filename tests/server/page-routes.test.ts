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
    const { head, bodyEnd } = await pageChunkTags("/people", built);
    expect(head).toBe(
        '<link rel="stylesheet" crossorigin href="/assets/People-1.css">',
    );
    // Scripts start behind the page's own HTML, so they are not in the head.
    expect(bodyEnd).toBe(
        '<link rel="modulepreload" crossorigin href="/assets/shared-1.js"><link rel="modulepreload" crossorigin href="/assets/People-1.js">',
    );
    // A page without code of its own, and a build that lacks the page.
    for (const path of ["/about", "/robots"])
        expect(await pageChunkTags(path, built)).toEqual({ head: "", bodyEnd: "" });
});
