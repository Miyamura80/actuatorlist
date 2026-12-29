// Captures the no-WebGL / dormant-scene posters for the 3D kit into
// frontend/public/posters/<scene id>.webp. Run after intentional scene changes:
//
//   cd frontend && bun run build && cd ..
//   PORT=4317 bun run scripts/serve_frontend.ts &
//   bun frontend/scripts/capture-posters.ts http://localhost:4317 [scene ids...]
//
// Reduced motion is emulated so every scene renders its deterministic end
// state: explodes fully exploded, loops at their poster frame. Pass scene ids
// to capture only those; CHROME_PATH picks a browser binary.
import { chromium } from "playwright-core";
import { PROCESS_CHAINS } from "../../src/supply-chain/processes";
import { PRODUCT_ID } from "../../src/supply-chain/processes/layout";
import { stepUrl } from "../../src/supply-chain/processes/views";
import { ALTS_PATH, ALT_TECHS } from "../../src/supply-chain/alts";
import { BOM_CASES, bomCasePath, caseScene } from "../../src/supply-chain/bom";
import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../src/supply-chain/scenes/site-art";
import { DEMO_SCENES, MAGNET_PRESS_LOOP } from "../../src/supply-chain/scenes/demos";

const [base = "http://localhost:4317", ...only] = process.argv.slice(2);
const out = `${import.meta.dir}/../public/posters`;

interface Target {
    id: string;
    url: string;
    // A tab to open first (the lab page shows one scene at a time).
    tab?: string;
    // A section to scroll into view first (the scene loads when visible).
    scroll?: string;
    // Shown small and unlabelled outside the kit.
    bare?: boolean;
    // Pixel ratio: step cards draw the stage small, so they capture at 2x.
    scale: number;
}

// The lab page shows the kit demos; /manufacturing?chain=<id>#step= opens a
// step card with its loop (or the product explode) as the page's only scene.
// Each tab opens in the look the site uses. Robots have their own file names.
const ROBOTS = { robot_arm: "robot-arm", humanoid: "robot-humanoid", quadruped: "robot-quadruped" };
const LAB: Target[] = [
    ...[...DEMO_SCENES, HERO_ACTUATOR, PRODUCT_CONCEPT, MAGNET_PRESS_LOOP].map((s) => [s.id, s.id]),
    ...Object.entries(ROBOTS),
].map(([tab, id]) => ({
    id: id as string,
    url: `${base}/lab/supply-chain`,
    tab: `#x3-tab-${tab}`,
    bare: tab === HERO_ACTUATOR.id || tab === PRODUCT_CONCEPT.id,
    scale: 1,
}));
const STEPS: Target[] = PROCESS_CHAINS.flatMap((c) => [
    ...c.steps
        .filter((s) => s.animation && s.animation.id !== MAGNET_PRESS_LOOP.id)
        .map((s) => ({ id: s.animation?.id ?? s.id, url: `${base}${stepUrl(c, s.id)}`, scale: 2 })),
    ...(c.productScene ? [{ id: c.productScene.id, url: `${base}${stepUrl(c, PRODUCT_ID)}`, scale: 2 }] : []),
]);
// /alts?tech=<id> opens that technology's spec card with its scene.
const ALTS: Target[] = ALT_TECHS.map((t) => ({
    id: t.scene.spec.id,
    url: `${base}${ALTS_PATH}?tech=${t.id}`,
    scroll: ".al-sp-stage .x3-stage",
    scale: 2,
}));
// Each /bom case page has one explode.
const BOM: Target[] = BOM_CASES.map((c) => ({
    id: caseScene(c).id,
    url: `${base}${bomCasePath(c.slug)}`,
    scroll: ".bm-explode .x3-stage",
    scale: 2,
}));
const TARGETS = [...LAB, ...STEPS, ...ALTS, ...BOM].filter((t) => only.length === 0 || only.includes(t.id));

const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pages = new Map<number, Awaited<ReturnType<typeof browser.newPage>>>();
for (const t of TARGETS) {
    const page =
        pages.get(t.scale) ??
        (await browser.newPage({
            viewport: { width: 1280, height: 900 },
            deviceScaleFactor: t.scale,
            reducedMotion: "reduce",
        }));
    pages.set(t.scale, page);
    await page.goto("about:blank");
    await page.goto(t.url, { waitUntil: "networkidle" });
    if (t.scroll) await page.locator(t.scroll).scrollIntoViewIfNeeded();
    if (t.tab) {
        const tab = page.locator(t.tab);
        await tab.scrollIntoViewIfNeeded();
        await tab.click();
    }
    // Under reduced motion a loop holds its poster frame until played; the
    // canvas still mounts once the scene holds the WebGL slot.
    await page.waitForSelector('figure.x3[data-ready="true"]', { timeout: 30_000 });
    // The picture is averaged from many exposures; wait for the last one.
    const stage = page.locator('figure.x3[data-ready="true"] .x3-stage').first();
    await page.mouse.move(0, 0);
    await stage.locator('canvas[data-settled="true"]').waitFor({ timeout: 180_000 });
    await stage.scrollIntoViewIfNeeded();
    await stage.evaluate((el, bare) => {
        for (const tag of el.querySelectorAll<HTMLElement>(".x3-tag")) tag.style.visibility = bare ? "hidden" : "";
    }, t.bare ?? false);
    const clip = await stage.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height, scale: 1 };
    });
    const cdp = await page.context().newCDPSession(page);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "webp", quality: 88, clip });
    await cdp.detach();
    await Bun.write(`${out}/${t.id}.webp`, Buffer.from(data, "base64"));
    console.log(`Captured ${t.id}`);
}
await browser.close();
