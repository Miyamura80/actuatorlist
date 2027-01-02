import { expect, test } from "bun:test";
import { CNC_MAKERS, DEMAND, SOURCES, cncShare, shareText } from "@/supply-chain/cnc";
import { changeText } from "@/supply-chain/cnc/demand";
import { get as getShared } from "./agent-helpers";

const KEY = { "x-forwarded-for": "cnc-test" };
const get = (path: string, headers = {}) => getShared(path, { ...KEY, ...headers });

test("/sc/cnc is served, described and linked site-wide", async () => {
    const res = await get("/sc/cnc");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>CNC machine demand and makers");
    expect(html).toContain('"@type":"Dataset"');
    expect(html).toContain('href="/sc/cnc"');
    expect(await (await get("/sitemap.xml")).text()).toContain("/sc/cnc");
    expect(await (await get("/llms.txt")).text()).toContain("/sc/cnc.md");
    expect(await (await get("/sc.md")).text()).toContain("/sc/cnc");
});

test("the markdown twin has every year, maker and source", async () => {
    for (const res of [
        await get("/sc/cnc.md"),
        await get("/sc/cnc", { accept: "text/markdown" }),
    ]) {
        expect(res.status).toBe(200);
        const md = await res.text();
        for (const s of DEMAND)
            for (const p of s.points) expect(md).toContain(`| ${p.year}`);
        for (const m of CNC_MAKERS) expect(md).toContain(`| ${m.name} |`);
        for (const s of Object.values(SOURCES)) expect(md).toContain(s.title);
        expect(md).not.toContain(String.fromCharCode(0x2014));
    }
});

test("shares say how sure they are, and never pass the whole company", () => {
    const share = (id: string) => {
        const m = CNC_MAKERS.find((x) => x.id === id);
        return m && shareText(m);
    };
    expect(share("jtekt")).toBe("11%");
    expect(share("okuma")).toBe("~100%");
    expect(share("fanuc")).toBe("≤15%");
    for (const m of CNC_MAKERS) expect(cncShare(m)).toBeLessThanOrEqual(1);
});

test("a change is given only between comparable years", () => {
    const [japan, world] = DEMAND;
    const change = (s: typeof japan, year: number) => {
        const p = s.points.find((x) => x.year === year);
        return p ? changeText(s, p) : undefined;
    };
    expect(change(japan, 2025)).toBe("+8.0% on 2024");
    expect(change(japan, 2026)).toBe("+43.5% on the same months of 2025");
    expect(change(world, 2016)).toBeNull();
    expect(change(world, 2018)).toBe("+4.8% on 2017");
});
