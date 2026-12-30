// Renders the link-preview cards into media/og-<name>.png (1200x630):
//
//   bun frontend/scripts/og-cards/render.tsx [names...]
//
// CHROME_PATH picks a browser binary; Inter and JetBrains Mono must be
// installed. Beside each image it writes src/server/agent/og-cards/<name>.json:
// the data drawn, which a test compares with the live data, and a version (the
// image's hash) for the og:image URL, so link scrapers refetch a new card.
// "image" is the site-wide default card. To add a card, add a module like startups.tsx and list it in CARDS.
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BrandMark } from "../../src/components/BrandMark";
import { home } from "./home";
import { investors } from "./investors";
import { startups } from "./startups";

const CARDS: Record<string, () => { card: unknown; body: ReactElement }> = { image: home, investors, startups };

const root = resolve(import.meta.dir, "../../..");
const only = process.argv.slice(2);
const unknown = only.filter((n) => !(n in CARDS));
if (unknown.length) throw new Error(`No such card: ${unknown.join(", ")}`);

// The site's own colour and font tokens.
const tokens = (await Bun.file(`${root}/frontend/src/index.css`).text()).match(/:root \{[^}]*\}/)?.[0];
if (!tokens) throw new Error("No :root tokens in index.css");

const FRAME = `
* { box-sizing: border-box; }
body {
    margin: 0; width: 1200px; height: 630px; padding: 44px 64px 0; overflow: hidden; position: relative;
    color: var(--text); font-family: var(--sans); -webkit-font-smoothing: antialiased;
    background: linear-gradient(#111 1px, transparent 1px) 0 0 / 40px 40px, linear-gradient(90deg, #111 1px, transparent 1px) 0 0 / 40px 40px, var(--black);
}
body::after { content: ""; position: absolute; inset: auto 0 0; height: 6px; background: var(--cyan-dim); }
.brand { display: flex; align-items: center; gap: 12px; font-size: 25px; font-weight: 500; }
.brand small { padding: 3px 6px; border: 1px solid var(--line-strong); border-radius: 4px; font: 400 13px/1.2 var(--mono); color: var(--muted); }
.kicker { margin: 0; font: 600 16px/1 var(--mono); letter-spacing: 0.08em; text-transform: uppercase; color: var(--cyan); }
h1 { margin: 6px 0 0; font-size: 58px; line-height: 1.1; font-weight: 800; letter-spacing: -0.035em; }
`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// Cards name site images by path; answer them from frontend/public.
await page.route("http://card.local/**", (route) =>
    route.fulfill({ path: `${root}/frontend/public${new URL(route.request().url()).pathname}` }),
);
for (const [name, build] of Object.entries(CARDS)) {
    if (only.length && !only.includes(name)) continue;
    const { card, body } = build();
    const html = renderToStaticMarkup(
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <base href="http://card.local/" />
                <style>{tokens + FRAME}</style>
            </head>
            <body>
                <div className="brand">
                    <BrandMark size={34} />
                    actuatorlist.com
                    <small>beta</small>
                </div>
                {body}
            </body>
        </html>,
    );
    await page.setContent(`<!doctype html>${html}`);
    // A missing image or font, or a clipped label, should stop the render, not ship.
    const broken = await page.evaluate(async () => {
        const images = [...document.images];
        await Promise.all(images.map((i) => i.decode().catch(() => {})));
        return images.filter((i) => !i.naturalWidth).map((i) => i.src);
    });
    if (broken.length) throw new Error(`Images did not load: ${broken.join(", ")}`);
    const missing = await page.evaluate(() => {
        const ctx = document.createElement("canvas").getContext("2d")!;
        const width = (font: string) => {
            ctx.font = `40px ${font}`;
            return ctx.measureText("actuatorlist 0123").width;
        };
        return ["Inter", "JetBrains Mono"].filter((f) => width(`"${f}", serif`) === width("serif"));
    });
    if (missing.length) throw new Error(`Install these fonts first: ${missing.join(", ")}`);
    const clipped = await page.evaluate(() =>
        [...document.querySelectorAll(".tile")]
            .filter((t) => t.scrollWidth > t.clientWidth || t.scrollHeight > t.clientHeight)
            .map((t) => t.textContent),
    );
    if (clipped.length) throw new Error(`Labels do not fit: ${clipped.join("; ")}`);

    const png = await page.screenshot();
    const version = new Bun.CryptoHasher("sha256").update(png).digest("hex").slice(0, 8);
    await Bun.write(`${root}/media/og-${name}.png`, png);
    const stamp = `${root}/src/server/agent/og-cards/${name}.json`;
    await Bun.write(stamp, JSON.stringify({ version, card }));
    await Bun.$`bunx biome format --write ${stamp}`.cwd(root).quiet();
    console.log(`og-${name}.png ${Math.round(png.length / 1024)} KB, v=${version}`);
}
await browser.close();
