import { expect, test } from "bun:test";
import { get } from "./agent-helpers";

test("moved pages and posters redirect, keeping their query", async () => {
    const cases: [string, string][] = [
        ["/all", "/actuators?view=list"],
        [
            "/all?use=quadruped_leg&sel=cubemars-ak80-9",
            "/actuators?use=quadruped_leg&sel=cubemars-ak80-9&view=list",
        ],
        ["/all.md", "/actuators.md"],
        ["/posters/qdd-joint.png", "/posters/qdd-joint.webp"],
        ["/posters/qdd-joint.png?v=1", "/posters/qdd-joint.webp?v=1"],
    ];
    for (const [from, to] of cases) {
        const res = await get(from);
        expect({
            from,
            status: res.status,
            location: res.headers.get("location"),
        }).toEqual({
            from,
            status: 301,
            location: to,
        });
    }
});

test("the merged page owns the full table and the site search action", async () => {
    const md = await (await get("/actuators.md")).text();
    expect(md).toContain("# Robot actuators");
    expect(md).toContain("## All actuators");
    const html = await (await get("/")).text();
    expect(html).toContain("/actuators?view=list&q={search_term_string}");
    expect(html).not.toContain('href="/all"');
});

test("a malformed path is not found, not an error", async () => {
    expect((await get("/posters/%E0.png")).status).toBe(404);
});
