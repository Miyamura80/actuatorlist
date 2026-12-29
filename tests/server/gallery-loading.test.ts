import { expect, test } from "bun:test";
import { get } from "./agent-helpers";

function photoPreloads(html: string): string[] {
    const urls: string[] = [];
    new HTMLRewriter()
        .on('head link[rel="preload"][as="image"]', {
            element: (el) => {
                expect(el.getAttribute("fetchpriority")).toBe("high");
                urls.push(el.getAttribute("href") ?? "");
            },
        })
        .transform(html);
    return urls;
}

test("no page preloads a product photo", async () => {
    for (const path of [
        "/",
        "/actuators",
        "/robots",
        "/guides",
        "/actuators/cubemars-ak80-9",
        "/actuators.md",
    ]) {
        expect(photoPreloads(await (await get(path)).text()), path).toEqual([]);
    }
});
