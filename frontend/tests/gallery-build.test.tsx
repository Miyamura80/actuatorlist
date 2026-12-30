import "./happydom";
import { expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { renderToString } from "react-dom/server";
import { act } from "@testing-library/react";
import { spyOn } from "bun:test";
import { mountApp } from "../src/startup";
import type { Root } from "react-dom/client";
import { GalleryRoot } from "../src/GalleryRoot";
import { ACTUATORS } from "../src/lib/data";

// Exercise the same command Docker runs, not a test-only renderer.
test("production frontend build emits the exact initial gallery tree without duplicate preload", async () => {
    const dist = `${import.meta.dir}/../dist`;
    const file = Bun.file(`${dist}/actuators.html`);
    await Bun.write(file, ""); // A previous build must not mask a missing build step.
    await rm(`${dist}/actuator-pages`, { recursive: true, force: true });
    const build = Bun.spawn([process.execPath, "run", "build"], {
        cwd: `${import.meta.dir}/..`,
        stdout: "pipe",
        stderr: "pipe",
        env: { ...process.env, NODE_ENV: "production" },
    });
    const [stdout, stderr, exit] = await Promise.all([
        new Response(build.stdout).text(),
        new Response(build.stderr).text(),
        build.exited,
    ]);
    expect(exit, `${stdout}\n${stderr}`).toBe(0);
    expect(await file.exists()).toBe(true);
    const html = await file.text();
    expect(html).toContain('class="gallery-page"');
    // Every part's page is built too, and styled before any script runs: its
    // rules are in a stylesheet the shell links, not one a chunk brings later.
    const pages = await Promise.all(ACTUATORS.map((a) => Bun.file(`${dist}/actuator-pages/${a.id}.html`).text()));
    expect(pages.every((page) => page.includes('class="part-top"') && page.includes("<h1>"))).toBe(true);
    const shell = await Bun.file(`${dist}/index.html`).text();
    const sheets = [...shell.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"/g)];
    const css = (await Promise.all(sheets.map((m) => Bun.file(`${dist}${m[1]}`).text()))).join("");
    expect(css).toContain(".part-top{");
    const root = document.createElement("div");
    root.innerHTML = html;
    const cards = [...root.querySelectorAll<HTMLAnchorElement>("tr[data-id] .ac-part a")];
    // Every part is in the HTML, with its photo and a link to its own page.
    expect(cards.map((card) => card.getAttribute("href")).sort()).toEqual(
        ACTUATORS.map((a) => `/actuators/${encodeURIComponent(a.id)}`).sort(),
    );
    expect(
        root.querySelectorAll('.ac-part img[loading="lazy"][decoding="async"]'),
    ).toHaveLength(ACTUATORS.filter((a) => a.image_url).length);
    expect(root.querySelectorAll("link[rel=preload]")).toHaveLength(0);
    const rendered = document.createElement("div");
    rendered.innerHTML = renderToString(<GalleryRoot />);
    rendered.querySelectorAll("link[rel=preload]").forEach((node) => node.remove());
    expect(root.innerHTML).toBe(rendered.innerHTML);
    (
        window as unknown as { happyDOM: { setURL: (url: string) => void } }
    ).happyDOM.setURL("http://localhost:1/actuators");
    window.localStorage.clear();
    root.dataset.galleryPrerender = "true";
    document.body.append(root);
    const photos = [...root.querySelectorAll(".ac-part img")];
    photos.forEach((image) =>
        Object.defineProperty(image, "complete", { value: false }),
    );
    const errors = spyOn(console, "error");
    let mounted: Root | undefined;
    try {
        await act(async () => {
            mounted = await mountApp(root);
        });
        const after = [...root.querySelectorAll("tr[data-id] .ac-part a")];
        expect(after.length).toBe(cards.length);
        expect(after.every((node, index) => node === cards[index])).toBe(true);
        const afterPhotos = [...root.querySelectorAll(".ac-part img")];
        expect(afterPhotos.length).toBe(photos.length);
        expect(afterPhotos.every((node, index) => node === photos[index])).toBe(true);
        expect(errors).not.toHaveBeenCalled();
    } finally {
        await act(async () => {
            mounted?.unmount();
        });
        errors.mockRestore();
        root.remove();
    }
}, 60000);
