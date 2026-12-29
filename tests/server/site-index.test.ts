import { describe, expect, test } from "bun:test";
import { headerMenus } from "@/public-navigation";
import { allPages } from "@/server/agent/pages";
import { SITE_DOCUMENTS } from "@/server/agent/site-index/documents";
import { siteIndexGroups } from "@/server/agent/site-index/groups";
import { SITE_URL } from "@/server/site";
import { expectFrontmatter, get, getMarkdown, siteLinks } from "./agent-helpers";

const PATH = "/index";
const TWIN = "/site-index.md";

async function listing(): Promise<string> {
    const html = await (await get(PATH)).text();
    const m = /<div class="site-index">([\s\S]*?)<script>/.exec(html);
    if (!m?.[1]) throw new Error("no site index markup");
    return m[1];
}

const rowPaths = (html: string) =>
    [...html.matchAll(/<li><a href="([^"]+)"><span class="si-path">/g)].map(
        (m) => m[1] ?? "",
    );

async function sitemapPaths(): Promise<string[]> {
    const xml = await (await get("/sitemap.xml")).text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => new URL(m[1] ?? "").pathname,
    );
}

describe("/index lists the whole site", () => {
    test("every sitemap URL appears exactly once, in the HTML and the markdown", async () => {
        const expected = (await sitemapPaths()).sort();
        expect(expected).toContain(PATH);
        expect(rowPaths(await listing()).sort()).toEqual(expected);
        const md = await (await get(TWIN)).text();
        expect(siteLinks(md).sort()).toEqual(expected);
    });

    test("rows carry the page's own title and description", async () => {
        const html = await listing();
        for (const p of allPages()) {
            expect(html).toContain(
                `<span class="si-title">${Bun.escapeHTML(p.title)}</span><span class="si-desc">${Bun.escapeHTML(p.description)}</span>`,
            );
        }
    });

    test("folders are closed native details; counts add up to the total", async () => {
        const html = await listing();
        expect(html).toContain("<h2>/actuators</h2>");
        expect(html).not.toMatch(/<details[^>]*\sopen/);
        const counts = [...html.matchAll(/data-count>(\d+)</g)].map((m) =>
            Number(m[1]),
        );
        const total = counts.reduce((a, b) => a + b, 0);
        expect(total).toBe(rowPaths(html).length);
        expect(html).toContain(`role="status">${total} pages<`);
        // The controls that need the script stay hidden without it.
        expect(html).toMatch(/<input[^>]* hidden>/);
        expect(html).toContain('<div class="si-actions" hidden>');
    });

    test("sections follow the navigation and new pages place themselves", () => {
        const page = (path: string) => ({ path, title: path, description: path });
        const pages = [...allPages(), page("/brand-new"), page("/metals/brand-new")];
        const groups = siteIndexGroups(pages);
        const paths = (label: string) =>
            groups.find((g) => g.label === label)?.entries.map((e) => e.path);
        expect(paths("/metals")).toContain("/metals/brand-new");
        expect(paths("More")).toEqual(["/brand-new"]);
        for (const g of headerMenus().flatMap((m) => m.groups))
            expect(groups.map((x) => x.label)).toContain(g.label);
        // Every page of today has a home in the navigation.
        expect(siteIndexGroups(allPages()).map((g) => g.label)).not.toContain("More");
    });

    test("the documents it adds to the pages are served", async () => {
        for (const d of SITE_DOCUMENTS)
            expect({ path: d.path, status: (await get(d.path)).status }).toEqual({
                path: d.path,
                status: 200,
            });
    });
});

describe("/index and /index.md are different pages", () => {
    test("/index.md stays the homepage twin and /index.html the homepage", async () => {
        const res = await get("/index.md");
        expect(res.headers.get("link")).toContain(`<${SITE_URL}/>; rel="canonical"`);
        const md = await res.text();
        expect(md).toBe(await (await getMarkdown("/")).text());
        expect(md).not.toContain("# Site index");
        const home = await (await get("/index.html")).text();
        expect(home).toContain(`<link rel="canonical" href="${SITE_URL}/">`);
        expect(home).toContain('href="/index.md"');
    });

    test("/index negotiates its own markdown and points at its own twin", async () => {
        const html = await get(PATH);
        expect(html.status).toBe(200);
        expect(html.headers.get("content-type")).toStartWith("text/html");
        expect(html.headers.get("link")).toContain(
            `<${TWIN}>; rel="alternate"; type="text/markdown"`,
        );
        const body = await html.text();
        expect(body).toContain(`<link rel="canonical" href="${SITE_URL}/index">`);
        expect(body).toContain(
            `<link rel="alternate" type="text/markdown" href="${TWIN}"`,
        );
        expect(body).toContain("<h1>Site index</h1>");
        const twin = await get(TWIN);
        const negotiated = await getMarkdown(PATH);
        for (const res of [twin, negotiated]) {
            expect(res.headers.get("content-type")).toStartWith("text/markdown");
            expect(res.headers.get("link")).toContain(
                `<${SITE_URL}/index>; rel="canonical"`,
            );
        }
        const md = await twin.text();
        expectFrontmatter(md);
        expect(md).toContain("# Site index");
        expect(await negotiated.text()).toBe(md);
    });

    test("/index/ is a 404 like every other trailing slash, never the homepage", async () => {
        for (const path of ["/index/", "/about/", "/index/index.md"])
            expect({ path, status: (await get(path)).status }).toEqual({
                path,
                status: 404,
            });
    });
});

describe("ways in", () => {
    test("every 404 variant points at /index", async () => {
        const html = await (await get("/definitely-not-a-page")).text();
        const main = /<main[\s\S]*<\/main>/.exec(html)?.[0];
        expect(main).toContain(`<a href="${SITE_URL}/index">Browse all pages</a>`);
        const md = await (await getMarkdown("/definitely-not-a-page")).text();
        expect(md).toContain(`[Browse all pages](${SITE_URL}/index)`);
        const json = (await (await get("/.well-known/not-here")).json()) as {
            detail: string;
        };
        expect(json.detail).toContain(`${SITE_URL}/index for every page`);
    });

    test("the footer fold and llms.txt link to it", async () => {
        const about = await (await get("/about")).text();
        const fold = /<details class="site-footer-more">[\s\S]*?<\/details>/.exec(
            about,
        )?.[0];
        expect(fold).toContain('<a href="/index">Site index</a>');
        expect(await (await get("/llms.txt")).text()).toContain(`${SITE_URL}${TWIN}`);
    });
});
