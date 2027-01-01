import { expect, test } from "bun:test";
import { get, isOwnedPath } from "./agent-helpers";

test("static and fallback public headers expose native mobile navigation and active page", async () => {
    for (const path of [
        "/",
        "/robots",
        "/actuators",
        "/agents",
        "/faq",
        "/guides",
        "/patents",
        "/about",
    ]) {
        const html = await (await get(path)).text();
        expect(html).toContain('<header class="site-header">');
        expect(html).toContain('<details class="site-menu">');
        expect(html).toContain(
            '<summary aria-label="Menu" aria-controls="public-navigation"><svg',
        );
        // Pages linked from the header (or its dropdowns) mark themselves current.
        if (["/", "/robots", "/actuators", "/patents"].includes(path))
            expect(html).toContain(`href="${path}" aria-current="page"`);
        expect(html).toContain('class="site-stage">beta');
    }
});

test("the fallback header wordmark carries the short domain", async () => {
    const html = await (await get("/faq")).text();
    expect(html).toContain(
        'aria-label="actuatorlist home"><span><b>actu</b><span class="site-brand-tail" data-short=".fyi"><b>ator</b>list.com</span></span>',
    );
});

test("product footer follows the persistent specifications rather than the transient app root", async () => {
    const html = await (await get("/actuators/cubemars-ak80-9")).text();
    const sectionStart = html.indexOf('id="catalog-content"');
    const sectionEnd = html.indexOf("</section>", sectionStart);
    expect(sectionStart).toBeGreaterThan(-1);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    expect(html.indexOf('<footer class="site-footer"')).toBeGreaterThan(sectionEnd);
    expect([...html.matchAll(/<footer class="site-footer"/g)]).toHaveLength(1);
});

test("public pages have one grouped footer with valid internal links", async () => {
    for (const path of [
        "/",
        "/actuators",
        "/robots",
        "/agents",
        "/about",
        "/faq",
        "/guides",
        "/actuators/cubemars-ak80-9",
    ]) {
        const html = await (await get(path)).text();
        const footers = [
            ...html.matchAll(/<footer class="site-footer"[^>]*>([\s\S]*?)<\/footer>/g),
        ];
        expect(footers).toHaveLength(1);
        const footer = footers[0]?.[1];
        if (!footer) throw new Error(`Missing footer: ${path}`);
        for (const group of ["Catalog", "Agents", "Project"])
            expect(footer).toContain(`<h2>${group}</h2>`);
        expect(footer).toContain(
            '<details class="site-footer-more"><summary>All pages</summary>',
        );
        for (const href of ["/llms.txt", "/mcp", "/docs/api", "/agents.md"])
            expect(footer).toContain(`href="${href}"`);
        for (const match of footer.matchAll(/href="(\/[^"#]*)"/g)) {
            const href = match[1];
            if (!href) throw new Error("Missing footer href");
            // /mcp answers POST only; its own tests cover it.
            if (!isOwnedPath(href)) continue;
            expect((await get(href)).status).toBe(200);
        }
    }
});

test("the header links the site's X account", async () => {
    const html = await (await get("/faq")).text();
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).toContain(
        '<a href="https://x.com/actuatorguy" class="site-x" aria-label="@actuatorguy on X"',
    );
});
