// Page speed test (`make profile_pages`): starts the built server behind a gzip
// proxy (production sits behind a CDN that compresses), loads each page with an
// empty cache in headless Chromium, on a desktop and on a throttled phone, and
// prints medians. Usage: scripts/README.md.
//
// Only this machine is contacted: every other host (web fonts, logos) is
// blocked, so its cost is not in the numbers. Chromium draws WebGL on the CPU
// here, so blocking time on a page with a live 3D scene is an upper bound;
// --block=Stage- leaves the scene out.
import { parseArgs } from "node:util";
import { chromium, type Browser } from "playwright-core";
import { compareTable, type Load, medians, type Report, resultTable, type Row } from "./page-speed";

const ROOT = `${import.meta.dir}/../..`;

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

const { values: options, positionals } = parseArgs({
    options: {
        pages: {
            type: "string",
            default:
                "/,/actuators,/actuators/cubemars-ak80-9,/compare,/robots,/humanoids,/prices,/market,/metals,/metals/market,/idiot,/sc,/people,/index",
        },
        device: { type: "string", default: "desktop,phone" },
        runs: { type: "string", default: "3" },
        // Drops matching script URLs, to see what a chunk costs.
        block: { type: "string", default: "" },
        json: { type: "string" },
        compare: { type: "boolean", default: false },
    },
    allowPositionals: true,
});

function fail(message: string): never {
    console.error(message);
    process.exit(1);
}

if (options.compare) {
    if (positionals.length !== 2) fail("usage: --compare old.json new.json");
    const [before, after] = await Promise.all(positionals.map((f): Promise<Report> => Bun.file(f).json()));
    console.log(`old > new, lower is better\n\n${compareTable(before, after)}`);
    process.exit(0);
}

const runs = Number(options.runs);
if (!Number.isInteger(runs) || runs < 1) fail("--runs must be a whole number of 1 or more");
if (positionals.length) fail(`unknown argument: ${positionals.join(" ")}`);
const block = options.block;
const paths = options.pages.split(",");
if (paths.some((p) => !p.startsWith("/"))) fail("--pages takes paths like /,/robots");
const devices = options.device.split(",").map((name) => {
    if (name !== "desktop" && name !== "phone") return fail("--device takes desktop, phone or both");
    return { name, ...DEVICES[name] };
});
if (!(await Bun.file(`${ROOT}/frontend/dist/index.html`).exists())) fail("no build found: run `bun run build` first");

// Runs in the page before anything else.
function observe() {
    const w = window as unknown as { __p: Record<string, number>; __long: [number, number][] };
    w.__p = { lcp: 0, fcp: 0, cls: 0, react: 0 };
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
        if (!w.__p.react) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
}

const QUIET_MS = 2500;
const LIMIT_MS = 60_000;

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
    const inFlight = new Set<string>();
    cdp.on("Network.requestWillBeSent", (e) => {
        inFlight.add(e.requestId);
        urls.set(e.requestId, e.request.url);
    });
    cdp.on("Network.loadingFailed", (e) => inFlight.delete(e.requestId));
    cdp.on("Network.loadingFinished", (e) => {
        inFlight.delete(e.requestId);
        sizes.push({ url: urls.get(e.requestId) ?? "", bytes: e.encodedDataLength });
    });
    const answer = await page.goto(url, { waitUntil: "load" });
    if (!answer?.ok()) throw new Error(`${new URL(url).pathname} answered ${answer?.status()}`);
    const { pathname } = new URL(url);
    const started = Date.now();
    let seen = -1;
    // Settled: nothing in flight, and no new response or long task for QUIET_MS.
    for (;;) {
        const before = sizes.length;
        await page.waitForTimeout(QUIET_MS);
        const long = await page.evaluate(() => (window as unknown as { __long: unknown[] }).__long.length);
        if (!inFlight.size && long === seen && sizes.length === before) break;
        seen = long;
        if (Date.now() - started < LIMIT_MS) continue;
        // A half-loaded page would look faster than it is.
        if (inFlight.size) throw new Error(`${pathname} was still downloading after ${LIMIT_MS / 1000} s`);
        console.error(`${pathname} was still busy after ${LIMIT_MS / 1000} s: its blocking time is a lower bound`);
        break;
    }
    const { p, long } = await page.evaluate(() => {
        const w = window as unknown as { __p: Record<string, number>; __long: [number, number][] };
        return { p: w.__p, long: w.__long };
    });
    const { metrics } = await cdp.send("Performance.getMetrics");
    await context.close();
    const js = sizes.filter((s) => s.url.endsWith(".js")).sort((a, b) => b.bytes - a.bytes);
    const kb = (list: typeof sizes) => list.reduce((n, s) => n + s.bytes, 0) / 1024;
    return {
        transferKB: kb(sizes),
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

// A free port, so that a server that is already running is never measured.
function freePort(): number {
    const probe = Bun.serve({ port: 0, fetch: () => new Response() });
    const { port } = probe;
    probe.stop(true);
    return port ?? fail("no free port");
}

const port = freePort();
const server = Bun.spawn(["bun", "run", "scripts/serve_frontend.ts"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), GA4_MEASUREMENT_ID: "" },
    stdout: "ignore",
    stderr: "inherit",
});
const origin = `http://127.0.0.1:${port}`;
let proxy: ReturnType<typeof gzipProxy> | undefined;
let browser: Browser | undefined;
try {
    while (!(await fetch(`${origin}/healthz`).catch(() => null))?.ok) {
        if (server.exitCode !== null) throw new Error("the server did not start");
        await Bun.sleep(50);
    }
    proxy = gzipProxy(origin);
    browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    });
    const pages: Row[] = [];
    for (const device of devices)
        for (const path of paths) {
            console.error(`${device.name} ${path}`);
            const loads: Load[] = [];
            for (let i = 0; i < runs; i++)
                loads.push(await load(browser, `http://127.0.0.1:${proxy.port}${path}`, device));
            pages.push({ device: device.name, path, ...medians(loads) });
        }
    console.log(resultTable(pages));
    const report: Report = { runs, block, pages };
    if (options.json) await Bun.write(options.json, `${JSON.stringify(report, null, 2)}\n`);
} finally {
    await browser?.close();
    proxy?.stop(true);
    server.kill();
}
