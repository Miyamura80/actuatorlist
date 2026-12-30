import { expect, test } from "bun:test";
import { heatLeftOut, heatRuns, heldFor } from "@/benchmarks/heat";
import { get as getShared } from "./agent-helpers";

const KEY = { "x-forwarded-for": "heat-curves-test" };
const get = (path: string, headers = {}) => getShared(path, { ...KEY, ...headers });

test("/heat-curves is served, described and linked site-wide", async () => {
    const res = await get("/heat-curves");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>Robot actuator heat curves");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('<a href="/heat-curves"');
    expect(await (await get("/sitemap.xml")).text()).toContain("/heat-curves");
    expect(await (await get("/llms.txt")).text()).toContain("/heat-curves.md");
});

test("the markdown twin has every point, the conditions and the caveats", async () => {
    for (const res of [
        await get("/heat-curves.md"),
        await get("/heat-curves", { accept: "text/markdown" }),
    ]) {
        expect(res.status).toBe(200);
        const md = await res.text();
        for (const r of [...heatRuns(), ...heatLeftOut()]) {
            for (const p of r.thermal ?? [])
                expect(md).toContain(`${p.torqueNm} N·m ${heldFor(r, p)}`);
            expect(md).toContain(`/actuators/${r.actuatorId}`);
        }
        for (const r of heatRuns()) expect(md).toContain(r.source?.url ?? "missing");
        const out = md.slice(md.indexOf("## Not on the chart"));
        expect(out).toContain("RobStride 01");
        expect(out).toContain("match the RS02 manual entry for entry");
        expect(md).toContain("none is an independent test");
        expect(md).toContain("not a ranking");
        expect(md).toContain("not temperature readings");
        expect(md).toContain("345 x 345 mm aluminium");
        expect(md).not.toContain(String.fromCharCode(0x2014));
    }
});
