import { describe, expect, test } from "bun:test";
import { ACTUATORS } from "@/catalog";
import { allPages } from "@/server/agent/pages";
import { cardFor } from "@/server/og";
import { FIGURES, figureText } from "@/server/og/actuator-card";
import { type El, drawingVersion } from "@/server/og/draw";
import sharp from "sharp";
import { get } from "./agent-helpers";

const image = (html: string) =>
    /<meta property="og:image" content="https:\/\/actuatorlist\.com([^"]+)">/.exec(
        html,
    )?.[1] ?? "";

const texts = (el: El): string[] =>
    (Array.isArray(el.props.children) ? el.props.children : []).flatMap((c) =>
        c && typeof c === "object" ? texts(c) : c ? [String(c)] : [],
    );

describe("drawn link-preview cards", () => {
    test.each([
        "/actuators/cubemars-ak80-9",
        "/actuators/mabuchi-ia-ib-a3bza",
        "/comparisons/cubemars-ak80-9-vs-xiaomi-cybergear",
        "/robots",
        "/japan",
        "/metals/europe",
        "/docs/api",
    ])("%s has its own image", async (path) => {
        const url = image(await (await get(path)).text());
        expect(url).toStartWith(`/og${path}.jpg?v=`);
        const res = await get(url);
        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toBe("image/jpeg");
        const { width, height } = await sharp(await res.arrayBuffer()).metadata();
        expect([width, height]).toEqual([1200, 630]);
    });

    test("no two pages share an image", async () => {
        const pages = allPages();
        const urls = await Promise.all(
            pages.map(async (p) => image(await (await get(p.path)).text())),
        );
        expect(urls.every(Boolean)).toBe(true);
        expect(new Set(urls).size).toBe(pages.length);
    });

    // The bundled fonts hold Latin only: anything else would draw as a box.
    test("every card's text is in the bundled fonts, with no n/a", () => {
        for (const page of allPages()) {
            const text = texts(cardFor(page).body).join(" ");
            expect(text).toMatch(/^[\u0020-\u00ff]*$/);
            expect(text).not.toMatch(/n\/a|null|undefined|NaN/);
        }
    });

    // Shared images outlive the numbers, so only spec cards carry any.
    test("a general page's card holds its title and nothing else", () => {
        for (const page of allPages()) {
            if (/^\/(actuators|comparisons)\/./.test(page.path)) continue;
            const text = texts(cardFor(page).body).join(" ");
            const own = `actuatorlist.com beta ${page.title}`.toLowerCase();
            for (const word of text.toLowerCase().split(" "))
                expect(own).toContain(word);
        }
    });

    test("the version changes with the card", () => {
        const [a, b] = allPages().slice(0, 2).map(cardFor);
        if (!a || !b) throw new Error("no pages");
        expect(drawingVersion(a)).toBe(drawingVersion(a));
        expect(drawingVersion(a)).not.toBe(drawingVersion(b));
        // A picture replaced under the same name counts as a change.
        const swapped = (src: string) => `new ${src}`;
        expect(a.pictures.length).toBeGreaterThan(0);
        expect(drawingVersion(a, swapped)).not.toBe(drawingVersion(a));
    });

    test("an unknown page has no image", async () => {
        expect((await get("/og/actuators/nope.jpg")).status).toBe(404);
        expect((await get("/og/robots.png")).status).toBe(404);
    });

    test("small ratings keep two decimals and caveats keep their mark", () => {
        const figure = (id: string, field: string) => {
            const a = ACTUATORS.find((x) => x.id === id);
            const f = FIGURES.find((x) => x.field === field);
            return a && f ? figureText(a, f) : undefined;
        };
        expect(figure("genius-control-ls-s-ftm06016", "rated_torque_nm")).toBe(
            "0.85 N·m",
        );
        expect(figure("cubemars-ak80-9", "weight_g")).toBe("485 g*");
    });
});
