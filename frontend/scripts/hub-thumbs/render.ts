// Renders the /sc thumbnails into frontend/public/sc-thumbs/<name>.webp:
//
//   bun frontend/scripts/hub-thumbs/render.ts [names...]
//
// CHROME_PATH picks a browser binary. Scenes read the site's own data (money
// raised, deals per year, part costs), so run it again when those change.
import { chromium } from "playwright-core";

const only = process.argv.slice(2);
const out = `${import.meta.dir}/../../public/sc-thumbs`;

const built = await Bun.build({ entrypoints: [`${import.meta.dir}/page.ts`], target: "browser" });
if (!built.success) throw new AggregateError(built.logs, "Bundle failed");
const script = await built.outputs[0]!.text();

const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(e.message));
page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.setContent("<!doctype html><title>thumbs</title>");
await page.addScriptTag({ content: script, type: "module" });
await page.waitForFunction(() => "shotNames" in window);
const names = await page.evaluate(() => (window as unknown as { shotNames: string[] }).shotNames);
for (const name of names.filter((n) => only.length === 0 || only.includes(n))) {
    const url = await page.evaluate((n) => (window as unknown as { renderShot(n: string): string }).renderShot(n), name);
    const bytes = Buffer.from(url.split(",")[1]!, "base64");
    await Bun.write(`${out}/${name}.webp`, bytes);
    console.log(`${name} ${Math.round(bytes.length / 1024)} KB`);
}
await browser.close();
