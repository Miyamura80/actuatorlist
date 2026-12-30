// Retakes README screenshots into media/readme/<name>.webp from a running build:
//
//   cd frontend && bun run build && cd ..
//   PORT=4317 bun run scripts/serve_frontend.ts &
//   bun frontend/scripts/capture-readme.ts http://localhost:4317 [names...]
//
// CHROME_PATH picks a browser binary.
import { chromium } from "playwright-core";

const [base = "http://localhost:4317", ...only] = process.argv.slice(2);
const out = `${import.meta.dir}/../../media/readme`;

interface Shot {
    name: string;
    path: string;
    selector: string;
    // A fold to open first, by its title.
    fold?: string;
    width?: number;
}

const SHOTS: Shot[] = [
    { name: "pareto-frontier", path: "/", selector: "#scatter > .chart-scroll" },
    { name: "torque-density-ranking", path: "/", selector: "#scatter .fold[open] .chart-scroll", fold: "Top 20 by torque density" },
    { name: "actuator-price-trends", path: "/trends?chart=actuator-prices", selector: ".tr-panel" },
    { name: "humanoid-shipments", path: "/trends?chart=humanoid-share", selector: ".tr-panel" },
    { name: "us-policy-tracker", path: "/policy#measure=us-dod-mp-partnership-2025", selector: ".pl-card" },
    { name: "japan-supply-chain", path: "/japan", selector: ".cp-mapwrap .mk-map" },
    { name: "south-korea-supply-chain", path: "/korea", selector: ".cp-mapwrap .mk-map" },
    { name: "people-map", path: "/people", selector: ".pp-map", width: 1100 },
];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const shot of SHOTS) {
    if (only.length && !only.includes(shot.name)) continue;
    const page = await browser.newPage({
        viewport: { width: shot.width ?? 1440, height: 1200 },
        deviceScaleFactor: 2,
        reducedMotion: "reduce",
    });
    await page.goto(base + shot.path, { waitUntil: "load" });
    if (shot.fold) await page.locator(".fold-summary", { hasText: shot.fold }).click();
    const target = page.locator(shot.selector).first();
    await target.scrollIntoViewIfNeeded();
    // Maps and charts settle their labels after they first draw.
    await page.waitForTimeout(2000);
    const png = (await target.screenshot()).toString("base64");
    const webp = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext("2d")!.drawImage(image, 0, 0);
        return canvas.toDataURL("image/webp", 0.88).split(",")[1]!;
    }, png);
    const bytes = Buffer.from(webp, "base64");
    await Bun.write(`${out}/${shot.name}.webp`, bytes);
    console.log(`${shot.name}.webp ${Math.round(bytes.length / 1024)} KB`);
    await page.close();
}
await browser.close();
