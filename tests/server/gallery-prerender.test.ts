import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Isolated process: shell caching and DIST_DIR must not leak into other tests.
// This boundary does not import React or require an installed frontend/build.
test("the gallery and each actuator page serve the built React markup in their initial root", async () => {
    const dir = await mkdtemp(join(tmpdir(), "gallery-render-"));
    try {
        await writeFile(
            join(dir, "index.html"),
            '<html><head><title></title><meta name="description"></head><body><div id="root"></div></body></html>',
        );
        const gallery =
            '<div class="gallery-page"><a class="ac-hero" href="/actuators/nabtesco-rv-42n"><img src="/actuator-images/nabtesco-rv-42n.webp"></a></div>';
        await writeFile(join(dir, "actuators.html"), gallery);
        const part = '<div class="part-page"><h1>Built part page</h1></div>';
        await mkdir(join(dir, "actuator-pages"));
        await writeFile(join(dir, "actuator-pages", "cubemars-ak80-9.html"), part);
        await mkdir(join(dir, "pages"));
        await writeFile(join(dir, "pages", "people.html"), "<main>Built people</main>");
        const proc = Bun.spawn(
            [
                process.execPath,
                "-e",
                `
            import { renderSpaPage } from './src/server/agent/html/render.ts';
            import { findPage } from './src/server/agent/pages.ts';
            console.log(JSON.stringify(await Promise.all(['/actuators', '/', '/robots', '/actuators/cubemars-ak80-9', '/actuators/cubemars-ak70-10', '/people'].map(path => renderSpaPage(findPage(path))))));
        `,
            ],
            {
                cwd: process.cwd(),
                env: { ...process.env, DIST_DIR: dir },
                stdout: "pipe",
                stderr: "pipe",
            },
        );
        const output = await new Response(proc.stdout).text();
        expect(await proc.exited, await new Response(proc.stderr).text()).toBe(0);
        const pages = JSON.parse(output) as string[];
        expect(pages[0]).toContain(
            `<div id="root" data-gallery-prerender="true">${gallery}</div>`,
        );
        // Earlier rendering must not add a visible disclosure after the gallery.
        expect(pages[0]).not.toContain("<summary>Catalog details</summary>");
        expect(pages[0]).not.toContain('<details class="ga-page">');
        // A part's record follows its built page, with no short stand-in between.
        const [, , , built, unbuilt, people] = pages;
        expect(built).toContain(
            `<div id="root">${part}</div><section class="ga-page" id="catalog-content"`,
        );
        // Without its built file a part keeps the catalog text.
        expect(unbuilt).toContain('<div id="root"><div class="ga-page">');
        // Other pages keep their full text below the built page, under its one title.
        const root = people?.split('<div id="root">')[1] ?? "";
        expect(root).toStartWith('<main>Built people</main><div class="ga-page"');
        expect(root).not.toContain("<h1");
        expect(root.length).toBeGreaterThan(5000);
        for (const page of pages.slice(1)) {
            expect(page).not.toContain("data-gallery-prerender");
            expect(page).not.toContain('class="ac-hero"');
        }
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});
