import { describe, expect, test } from "bun:test";
import { MarketSchema } from "@/api/market";
import { HUMANOIDS } from "@/humanoids";
import {
    AI_ARMS_NOTE,
    AI_ROBOTICS_DEFINITION,
    BOTTOM_UP_FORMULA,
    MARKET_CHARTS,
    SOURCES,
} from "@/market";
import { mdText } from "@/server/agent/md";
import { get, getMarkdown } from "./agent-helpers";
import { callTool } from "./mcp-helpers";

describe("/market", () => {
    test("serves the SPA shell with a title and a Dataset node", async () => {
        const res = await get("/market");
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain("<title>Robot actuator market size and forecasts");
        expect(html).toContain('"@type":"Dataset"');
    });

    test("the .md twin has every chart, marks our estimates and lists every source", async () => {
        const md = await (await getMarkdown("/market")).text();
        for (const c of MARKET_CHARTS) expect(md).toContain(`### ${c.title}`);
        for (const s of Object.values(SOURCES)) expect(md).toContain(s.url);
        expect(md.match(/^# .+$/gm)).toEqual([
            "# Robot actuator market size and forecasts",
        ]);
        expect(md).toContain("$16.97B");
        expect(md).toContain("603,307");
        for (const c of MARKET_CHARTS) {
            expect(md).toContain(mdText(c.note));
            for (const s of c.series) expect(md).toContain(mdText(s.scope));
        }
        expect(md).toContain(BOTTOM_UP_FORMULA);
        expect(md).toContain("borrow the strain-wave price");
        expect(md).toContain("not priced");
        expect(md).toContain("Hands and drive wheels are left out");
        expect(md).toContain("our estimate");
        expect(md.match(/^### .+our estimate, projected\)/gm)).toHaveLength(5);
        expect(md.match(/our estimate, already happened\)/g)).toHaveLength(1);
        expect(md).not.toContain(String.fromCharCode(0x2014));
        const api = await (await get("/api/v1/market.md")).text();
        expect(api).toStartWith("# Robot actuator market");
        // The API twin carries every input of the JSON, note and all.
        const json = MarketSchema.parse(await (await get("/api/v1/market")).json());
        const inputs = api.split("## Inputs")[1] ?? "";
        expect(json.inputs.length).toBeGreaterThan(10);
        for (const i of json.inputs) expect(inputs).toContain(`| ${i.id} |`);
    });

    test("frames the market as AI robotics, with humanoid growth", async () => {
        const md = await (await getMarkdown("/market")).text();
        expect(md).toContain("The actuator market for AI robotics");
        expect(md).toContain(AI_ROBOTICS_DEFINITION);
        expect(md).toContain(AI_ARMS_NOTE);
        expect(md).toContain("| H1 2025 | H1 2026 | actual | 5,100 | 19,100 | 3.7 |");
        const json = MarketSchema.parse(await (await get("/api/v1/market")).json());
        expect(json.ai_robotics.robots).toEqual([
            "Humanoids",
            "Quadrupeds",
            "Cobots",
            "Industrial arms",
        ]);
        expect(json.robot_growth.steps[0]).toMatchObject({
            times: 3.75,
            projected: false,
        });
        const today = json.joint_flows.views[0]?.robots ?? [];
        expect(today.filter((r) => !r.ai_robotics).map((r) => r.robot)).toEqual([
            "Mobile robots",
        ]);
        expect(json.arms_vs_humanoids.arm_forecasts.map((f) => f.robots)).toEqual([
            649_000, 761_303, 806_000,
        ]);
        const race = json.arms_vs_humanoids.forecasts;
        expect(race.map((f) => f.arm_share_needed_by_usd < 1)).toEqual([
            true,
            true,
            true,
            false,
            false,
        ]);
        expect(md).toContain(
            "ahead of humanoids in 3 of 5 forecasts by dollars and 1 of 5",
        );
    });

    test("is in llms.txt, the sitemap and the navigation", async () => {
        expect(await (await get("/llms.txt")).text()).toContain("/market.md");
        expect(await (await get("/sitemap.xml")).text()).toContain("/market</loc>");
        expect(await (await get("/")).text()).toContain('<a href="/market">');
    });

    test("REST and MCP return the same data, and every cited id is listed", async () => {
        const rest = MarketSchema.parse(await (await get("/api/v1/market")).json());
        const mcp = MarketSchema.parse(
            (await callTool("get_market", {})).structuredContent,
        );
        expect(mcp).toEqual(rest);
        const ids = new Set(rest.sources.map((s) => s.id));
        const cited = [
            ...rest.sizes,
            ...rest.robot_growth.steps,
            ...rest.forecasts.flatMap((f) => f.series),
            ...rest.bottom_up.points,
            ...rest.joint_flows.views.flatMap((v) => v.robots),
            ...rest.splits,
            ...rest.inputs,
        ].flatMap((r) => r.source_ids);
        for (const id of cited) expect(ids.has(id)).toBe(true);
        const { robots, left_out } = rest.bottom_up.actuators_per_humanoid;
        expect(robots + left_out.length).toBe(HUMANOIDS.length);
        expect(left_out.map((r) => r.id)).toContain("sanctuary-phoenix");
        for (const s of rest.sizes) expect(s.projected).toBe(false);
        for (const v of rest.joint_flows.views) expect(v.projected).toBe(v.year > 2025);
        for (const p of rest.bottom_up.points) expect(p.projected).toBe(p.year > 2025);
        for (const p of rest.forecasts.flatMap((f) =>
            f.series.flatMap((s) => s.points),
        ))
            expect(p.projected).toBe(p.kind === "projection");
        const { points, actuators_per_humanoid } = rest.bottom_up;
        expect(points.length).toBeGreaterThan(0);
        for (const p of points)
            expect(p.actuators).toBe(
                Math.round(p.humanoids * actuators_per_humanoid.typical),
            );
        expect(rest.joint_flows.views[0]?.not_priced).toEqual([
            "Mobile robots",
            "Quadrupeds",
        ]);
    });
});
