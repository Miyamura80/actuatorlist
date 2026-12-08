import { describe, expect, test } from "bun:test";
import { FUNDS } from "@/investors";
import { METAL_INVESTORS, dealStartup } from "@/supply-chain/metals/investors";
import { METAL_STARTUPS, raisedText } from "@/supply-chain/metals/startups";
import { get } from "./agent-helpers";

describe("/metals/startups and /metals/investors", () => {
    test("both pages serve HTML and a markdown twin", async () => {
        for (const [path, h1] of [
            ["/metals/startups", "# Magnet metal startups"],
            ["/metals/investors", "# Who is paying for the magnet metal chain?"],
        ] as const) {
            expect((await get(path)).status).toBe(200);
            const md = await (await get(`${path}.md`)).text();
            expect(md).toContain(h1);
        }
    });

    test("the singular /metals/investor redirects to /metals/investors", async () => {
        const res = await get("/metals/investor");
        expect(res.status).toBe(301);
        expect(res.headers.get("location")).toBe("/metals/investors");
        expect((await get("/metals/investor.md")).headers.get("location")).toBe(
            "/metals/investors.md",
        );
    });

    test("every deal names a tracked startup and every top fund exists on /investors", () => {
        const funds = new Set(FUNDS.map((f) => f.name));
        for (const i of METAL_INVESTORS) {
            for (const d of i.deals) expect(dealStartup(d)).toBeDefined();
            if (i.topFund) expect(funds.has(i.topFund)).toBe(true);
        }
    });

    test("a total with undisclosed rounds reads as a floor", () => {
        const noveon = METAL_STARTUPS.find((s) => s.id === "noveon-magnetics");
        expect(noveon && raisedText(noveon)).toBe("$290M+");
    });
});
