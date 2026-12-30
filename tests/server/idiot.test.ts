import { expect, test } from "bun:test";
import { BOM_CASES, nodeMetrics } from "@/supply-chain/bom";
import { idiotText } from "@/supply-chain/bom/format";
import { get, getMarkdown } from "./agent-helpers";

test("/idiot is served, described and linked site-wide", async () => {
    const res = await get("/idiot");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>The idiot index of robot actuators");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('<a href="/idiot"');
    expect(await (await get("/sitemap.xml")).text()).toContain("/idiot");
    expect(await (await get("/llms.txt")).text()).toContain("/idiot.md");
    expect(html).toContain('href="/bom"');
});

test("the markdown twin carries the /bom indexes and the unknown share", async () => {
    for (const res of [await get("/idiot.md"), await getMarkdown("/idiot")]) {
        expect(res.status).toBe(200);
        const md = await res.text();
        for (const c of BOM_CASES)
            expect(md).toContain(
                `~${idiotText(nodeMetrics(c).get(c.root.id)?.idiot ?? 0)}`,
            );
        expect(md).toContain("Nobody publishes this (not known)");
        expect(md).toContain("Metal cut away (waste)");
        expect(md).toContain("not public");
        expect(md).toMatch(/^## Sources$/m);
        expect(md).not.toContain(String.fromCharCode(0x2014));
    }
});
