// Page load profile (`make profile_pages`): starts the built server behind a
// gzip proxy (production sits behind a CDN that compresses), loads each main
// page with an empty cache in headless Chromium, on a desktop and on a
// throttled phone, and prints medians. Method: docs/telemetry.md.
//
//   (cd frontend && bun run build)
//   CHROME_PATH=/path/to/chrome bun frontend/scripts/profile-pages.ts \
//       [--runs=3] [--only=/,/robots] [--block=Stage-] [--json=path]
//
// --block drops matching script URLs, to see what a chunk costs. Third-party
// hosts (web fonts, logos) are always blocked, so their cost is not included.
import { chromium, type Browser } from "playwright-core";

const ROOT = `${import.meta.dir}/../..`;
const arg = (name: string, fallback: string) =>
    process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const runs = Number(arg("runs", "3"));
const block = arg("block", "");
const PATHS = arg(
    "only",
    "/,/actuators,/actuators/cubemars-ak80-9,/compare,/robots,/humanoids,/prices,/market,/metals,/metals/market,/idiot,/sc,/people,/index",
).split(",");

const DEVICES = {
    desktop: {
        cpu: 1,
        network: { latency: 40, downKbps: 10_000 },
        context: { viewport: { width: 1440, height: 900 } },
    },
    // Lighthouse's phone: 4x slower CPU on slow 4G.
    phone: {
        cpu: 4,
        network: { latency: 150, downKbps: 1_600 },
        context: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
    },
};

// Runs in the page before anything else.
function observe() {
    const w = window as unknown as { __p: Record<string, number>; __long: [number, number][] };
    w.__p = { lcp: 0, fcp: 0, cls: 0, react: 0, scene: 0 };
    w.__long = [];
    const on = (type: string, each: (e: PerformanceEntry) => void) =>
        new PerformanceObserver((l) => l.getEntries().forEach(each)).observe({ type, buffered: true });
    on("largest-contentful-paint", (e) => (w.__p.lcp = e.startTime));
    on("paint", (e) => e.name === "first-contentful-paint" && (w.__p.fcp = e.startTime));
    on("longtask", (e) => w.__long.push([e.startTime, e.duration]));
    on("layout-shift", (e) => {
        const s = e as PerformanceEntry & { hadRecentInput: boolean; value: number };
        if (!s.hadRecentInput) w.__p.cls += s.value;
    });
    // React has taken over once it owns the nodes in #root.
    const look = () => {
        const first = document.querySelector("#root > *");
        if (!w.__p.react && first && Object.keys(first).some((k) => k.startsWith("__reactFiber")))
            w.__p.react = performance.now();
        if (!w.__p.scene && document.querySelector('.x3[data-ready="true"]')) w.__p.scene = performance.now();
        if (!w.__p.react || !w.__p.scene) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
}

interface Load {
    transferKB: number;
    jsKB: number;
    largestJs: string;
    fcp: number;
    lcp: number;
    cls: number;
    tbt: number;
    longest: number;
    scriptMs: number;
    reactMs: number;
    // First 3D frame: after navigation when the scene starts by itself, after
    // the tap when it waits for one; 0 when the page has no scene in view.
    sceneMs: number;
    sceneKB: number;
}

const QUIET_MS = 2500;
const LIMIT_MS = 25_000;

async function load(browser: Browser, url: string, device: (typeof DEVICES)[keyof typeof DEVICES]): Promise<Load> {
    const context = await browser.newContext(device.context);
    const page = await context.newPage();
    await page.route("**/*", (route) => {
        const target = route.request().url();
        const own = new URL(target).origin === new URL(url).origin;
        return own && !(block && target.includes(block)) ? route.continue() : route.abort();
    });
    await page.addInitScript(observe);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Performance.enable");
    const bytesPerSecond = (device.network.downKbps * 1000) / 8;
    await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: device.network.latency,
        downloadThroughput: bytesPerSecond,
        uploadThroughput: bytesPerSecond / 2,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: device.cpu });
    const urls = new Map<string, string>();
    const sizes: { url: string; bytes: number }[] = [];
    cdp.on("Network.responseReceived", (e) => urls.set(e.requestId, e.response.url));
    cdp.on("Network.loadingFinished", (e) =>
        sizes.push({ url: urls.get(e.requestId) ?? "", bytes: e.encodedDataLength }),
    );
    await page.goto(url, { waitUntil: "load" });
    const started = Date.now();
    let seen = -1;
    // Settled: no new response and no long task for QUIET_MS.
    while (Date.now() - started < LIMIT_MS) {
        const before = sizes.length;
        await page.waitForTimeout(QUIET_MS);
        const long = await page.evaluate(() => (window as unknown as { __long: unknown[] }).__long.length);
        if (long === seen && sizes.length === before) break;
        seen = long;
    }
    const { p, long } = await page.evaluate(() => {
        const w = window as unknown as { __p: Record<string, number>; __long: [number, number][] };
        return { p: w.__p, long: w.__long };
    });
    const { metrics } = await cdp.send("Performance.getMetrics");
    const loaded = [...sizes];
    let sceneMs = p.scene;
    const wake = page.locator(".x3-wake").first();
    if (!block && !sceneMs && (await wake.isVisible())) {
        const tapped = await page.evaluate(() => {
            const now = performance.now();
            document.querySelector<HTMLButtonElement>(".x3-wake")?.click();
            return now;
        });
        await page.waitForFunction(() => (window as unknown as { __p: Record<string, number> }).__p.scene > 0, null, {
            timeout: 60_000,
        });
        const at = await page.evaluate(() => (window as unknown as { __p: Record<string, number> }).__p.scene);
        sceneMs = at - tapped;
    }
    const scene = sizes.filter((s) => /\/(Stage|SiteScenes|ExplodeCanvas|ProcessLoopCanvas|RobotCanvas)-/.test(s.url));
    await context.close();
    const js = loaded.filter((s) => s.url.endsWith(".js")).sort((a, b) => b.bytes - a.bytes);
    const kb = (list: typeof sizes) => list.reduce((n, s) => n + s.bytes, 0) / 1024;
    return {
        transferKB: kb(loaded),
        jsKB: kb(js),
        largestJs: js
            .slice(0, 2)
            .map((s) => `${s.url.split("/").pop()?.replace(/-[\w-]{8}\.js$/, "")} ${Math.round(s.bytes / 1024)}`)
            .join(", "),
        fcp: p.fcp,
        lcp: p.lcp,
        cls: p.cls,
        tbt: long.reduce((n, [at, ms]) => n + (at + ms > p.fcp ? Math.max(0, ms - 50) : 0), 0),
        longest: Math.max(0, ...long.map(([, ms]) => ms)),
        scriptMs: (metrics.find((m) => m.name === "ScriptDuration")?.value ?? 0) * 1000,
        reactMs: p.react,
        sceneMs,
        sceneKB: kb(scene),
    };
}

function median(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function medians(loads: Load[]): Load {
    const [first] = loads;
    const of = (k: Exclude<keyof Load, "largestJs">) => Math.round(median(loads.map((l) => l[k])) * 1000) / 1000;
    return {
        transferKB: of("transferKB"),
        jsKB: of("jsKB"),
        largestJs: first?.largestJs ?? "",
        fcp: of("fcp"),
        lcp: of("lcp"),
        cls: of("cls"),
        tbt: of("tbt"),
        longest: of("longest"),
        scriptMs: of("scriptMs"),
        reactMs: of("reactMs"),
        sceneMs: of("sceneMs"),
        sceneKB: of("sceneKB"),
    };
}

// The server compressing each text body once, as the CDN does.
function gzipProxy(origin: string) {
    const cache = new Map<string, Promise<Response>>();
    const answer = async (path: string) => {
        const res = await fetch(origin + path);
        const type = res.headers.get("content-type") ?? "";
        const body = new Uint8Array(await res.arrayBuffer());
        const text = /text|javascript|json|xml|svg/.test(type);
        return new Response(text ? Bun.gzipSync(body) : body, {
            status: res.status,
            headers: { "content-type": type, ...(text ? { "content-encoding": "gzip" } : {}) },
        });
    };
    return Bun.serve({
        port: 0,
        async fetch(req) {
            const { pathname, search } = new URL(req.url);
            const path = pathname + search;
            const hit = cache.get(path) ?? answer(path);
            cache.set(path, hit);
            return (await hit).clone();
        },
    });
}

const port = 4391;
const server = Bun.spawn(["bun", "run", "scripts/serve_frontend.ts"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), GA4_MEASUREMENT_ID: "", OTEL_EXPORTER_OTLP_ENDPOINT: "" },
    stdout: "ignore",
    stderr: "inherit",
});
const origin = `http://127.0.0.1:${port}`;
while (!(await fetch(`${origin}/healthz`).catch(() => null))?.ok) {
    if (server.exitCode !== null) throw new Error("the server did not start");
    await Bun.sleep(50);
}
const proxy = gzipProxy(origin);
const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
    const report: ({ device: string; path: string } & Load)[] = [];
    for (const [name, device] of Object.entries(DEVICES))
        for (const path of PATHS) {
            const url = `http://127.0.0.1:${proxy.port}${path}`;
            const loads: Load[] = [];
            for (let i = 0; i < runs; i++) loads.push(await load(browser, url, device));
            const row = { device: name, path, ...medians(loads) };
            report.push(row);
            console.log(
                `${name} ${path}: ${Math.round(row.transferKB)} KB (JS ${Math.round(row.jsKB)}), FCP ${Math.round(row.fcp)}, LCP ${Math.round(row.lcp)}, React ${Math.round(row.reactMs)}, 3D ${Math.round(row.sceneMs)} (${Math.round(row.sceneKB)} KB), TBT ${Math.round(row.tbt)}, longest ${Math.round(row.longest)}, CLS ${row.cls.toFixed(3)}, script ${Math.round(row.scriptMs)} ms; ${row.largestJs}`,
            );
        }
    const json = arg("json", "");
    if (json) await Bun.write(json, `${JSON.stringify({ runs, block, pages: report }, null, 2)}\n`);
} finally {
    await browser.close();
    proxy.stop(true);
    server.kill();
}
