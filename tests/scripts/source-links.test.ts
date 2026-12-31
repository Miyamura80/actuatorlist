import { describe, expect, test } from "bun:test";
import { buildReport, collectLinks, judge, linksIn } from "../../scripts/source-links";

const PAGE = "https://example.com/docs/motor.pdf";

describe("source link check", () => {
    test("finds links in arrays, records and nested values", () => {
        const links = linksIn({
            LIST: [{ url: PAGE, title: "Motor" }],
            BY_ID: { a: { url: "https://example.com/a" } },
            LOCAL: { url: "/actuators" },
        });
        expect(links).toEqual([
            { url: PAGE, title: "Motor" },
            { url: "https://example.com/a", title: "https://example.com/a" },
        ]);
    });

    test("covers registries of every file name, each link once", async () => {
        const links = await collectLinks();
        expect(new Set(links.map((l) => l.url)).size).toBe(links.length);
        const files = new Set(links.flatMap((l) => l.files));
        expect(files).toContain("src/people/sources.ts");
        expect(files).toContain("src/supply-chain/country-pages/japan-sources.ts");
        expect(files).toContain("src/catalog/robot-sources.ts");
    });

    test("only a page that is gone counts as dead", () => {
        expect(judge(PAGE, 200, PAGE).state).toBe("ok");
        expect(judge(PAGE, 404, PAGE).state).toBe("dead");
        expect(judge(PAGE, 410, PAGE).state).toBe("dead");
        for (const status of [401, 403, 429, 500, 503, 999])
            expect(judge(PAGE, status, PAGE).state).toBe("unchecked");
    });

    test("a deep link that lands on a home page is dead, a home page is not", () => {
        expect(judge(PAGE, 200, "https://example.com/").state).toBe("dead");
        expect(judge(PAGE, 200, "https://example.com/en/").state).toBe("dead");
        expect(judge(PAGE, 200, "https://example.com/new/motor.pdf").state).toBe("ok");
        expect(
            judge("https://example.com/", 200, "https://www.example.com/en").state,
        ).toBe("ok");
    });

    test("reports dead links with where they are cited", () => {
        const base = { url: PAGE, title: "Motor", files: ["src/a/sources.ts"] };
        const report = buildReport([
            { ...base, verdict: { state: "ok" } },
            { ...base, verdict: { state: "unchecked", reason: "HTTP 403" } },
            {
                ...base,
                verdict: { state: "dead", reason: "page not found (404)" },
                archived: null,
            },
        ]);
        expect(report).toContain("3 source links: 1 work, 1 are dead, 1 could not");
        expect(report).toContain("Motor: page not found (404)");
        expect(report).toContain("Archived copy: none found");
        expect(report).toContain("`src/a/sources.ts`");
        expect(report.match(/Link:/g)).toHaveLength(1);
    });
});
