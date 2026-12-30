#!/usr/bin/env bun
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type SpanRow, byComponent, byRoute, percentile, table } from "./stats";

// Local server profile by component (`make profile`): starts the built server,
// walks pages, twins, API and MCP calls, and prints time per component, cold
// (first request for each path in a fresh process) and warm. Never point it at
// the deployed site. Method and reading guide: docs/telemetry.md.
//
//   bun run scripts/profile/run.ts [--cold=5] [--warm=30] [--json=path]

const ROOT = join(import.meta.dir, "../..");
const arg = (name: string, fallback: string) =>
    process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const coldRuns = Number(arg("cold", "5"));
const warmRounds = Number(arg("warm", "30"));

const PAGES = [
    "/",
    "/actuators",
    "/actuators/cubemars-ak80-9",
    "/compare",
    "/robots",
    "/humanoids",
    "/prices",
    "/market",
    "/metals",
    "/metals/market",
    "/idiot",
    "/sc",
    "/people",
    "/index",
    "/guides",
    "/privacy",
];
const TWINS = ["/index.md", "/actuators.md", "/actuators/cubemars-ak80-9.md"];
const DOCUMENTS = ["/llms.txt", "/llms-full.txt", "/sitemap.xml", "/openapi.json"];
const API = [
    "/api",
    "/api/v1/actuators?limit=20",
    "/api/v1/actuators.md?limit=20",
    "/api/v1/actuators/cubemars-ak80-9",
    "/api/v1/robots",
    "/api/v1/companies",
];
const MCP = [
    ["search_actuators", { limit: 5 }],
    ["get_actuator", { id: "cubemars-ak80-9" }],
    ["recommend_actuators", { min_peak_torque_nm: 10, max_weight_g: 1000 }],
    ["list_robots", {}],
] as const;
const MISSES = ["/no-such-page", "/assets/no-such-file.js"];

interface Call {
    label: string;
    path: string;
    init?: RequestInit;
}

async function calls(): Promise<Call[]> {
    const assets = await readdir(join(ROOT, "frontend/dist/assets")).catch(() => []);
    const entry = assets.filter((f) => /^index-.*\.(js|css)$/.test(f));
    if (entry.length === 0)
        throw new Error("frontend/dist is not built: run `bun run build` first");
    const gets = [
        ...PAGES,
        ...TWINS,
        ...DOCUMENTS,
        ...API,
        ...entry.map((f) => `/assets/${f}`),
        ...MISSES,
    ].map((path) => ({ label: path, path }));
    const tools = MCP.map(([name, args]) => ({
        label: `mcp ${name}`,
        path: "/mcp",
        init: {
            method: "POST",
            headers: {
                "content-type": "application/json",
                accept: "application/json, text/event-stream",
            },
            body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name, arguments: args },
            }),
        },
    }));
    return [...gets, ...tools];
}

interface Timing {
    label: string;
    status: number;
    bytes: number;
    ms: number;
}

let client = 0;

// Each request names a new client, so the API rate limit is not what we time.
async function timed(base: string, call: Call): Promise<Timing> {
    const headers = new Headers(call.init?.headers);
    headers.set("x-forwarded-for", `10.0.${client >> 8}.${client++ & 255}`);
    const started = performance.now();
    const res = await fetch(base + call.path, {
        ...call.init,
        headers,
        redirect: "manual",
    });
    const bytes = (await res.arrayBuffer()).byteLength;
    const ms = performance.now() - started;
    return { label: call.label, status: res.status, bytes, ms };
}

function freePort(): number {
    const probe = Bun.serve({ port: 0, fetch: () => new Response() });
    const { port } = probe;
    probe.stop(true);
    if (!port) throw new Error("no free port");
    return port;
}

interface Session {
    spans: SpanRow[];
    timings: Timing[];
    // Time from spawn to the first answered request.
    readyMs: number;
}

async function session(script: string, dir: string, list: Call[], rounds: number) {
    const port = freePort();
    const out = join(dir, `${port}.json`);
    const spawned = performance.now();
    const child = Bun.spawn(["bun", "run", script], {
        cwd: ROOT,
        env: {
            ...process.env,
            PORT: String(port),
            PROFILE_SPANS: out,
            OTEL_EXPORTER_OTLP_ENDPOINT: "",
        },
        stdout: "ignore",
        stderr: "inherit",
    });
    const base = `http://127.0.0.1:${port}`;
    while (child.exitCode === null) {
        const up = await fetch(`${base}/healthz`).catch(() => null);
        if (up?.ok) break;
        await Bun.sleep(2);
    }
    const result: Session = {
        spans: [],
        timings: [],
        readyMs: performance.now() - spawned,
    };
    for (let i = 0; i < rounds; i++)
        for (const call of list) result.timings.push(await timed(base, call));
    child.kill("SIGTERM");
    await child.exited;
    const file = Bun.file(out);
    if (await file.exists()) result.spans = await file.json();
    return result;
}

// Requests only: drops the startup trace and the readiness probe.
function requestSpans(spans: SpanRow[]): SpanRow[] {
    const byId = new Map(spans.map((s) => [s.id, s]));
    const rootOf = (s: SpanRow): SpanRow => {
        const up = s.parent ? byId.get(s.parent) : undefined;
        return up ? rootOf(up) : s;
    };
    return spans.filter(
        (s) => !["server.startup", "GET /healthz"].includes(rootOf(s).name),
    );
}

function perPath(cold: Timing[], warm: Timing[]) {
    return [...new Set(cold.map((t) => t.label))].map((label) => {
        const of = (list: Timing[]) => list.filter((t) => t.label === label);
        const ms = (list: Timing[], p: number) =>
            percentile(
                of(list).map((t) => t.ms),
                p,
            );
        const [first] = of(cold);
        return {
            label,
            status: first?.status ?? 0,
            bytes: first?.bytes ?? 0,
            cold: ms(cold, 50),
            p50: ms(warm, 50),
            p95: ms(warm, 95),
        };
    });
}

const dir = await mkdtemp(join(tmpdir(), "actuatorlist-profile-"));
try {
    const list = await calls();
    const plain: number[] = [];
    const cold: Session[] = [];
    for (let i = 0; i < coldRuns; i++) {
        // Startup as deployed, telemetry off.
        plain.push((await session("scripts/serve_frontend.ts", dir, [], 0)).readyMs);
        cold.push(await session("scripts/profile/server.ts", dir, list, 1));
    }
    const run = await session("scripts/profile/server.ts", dir, list, warmRounds + 1);
    const warm = { ...run, timings: run.timings.slice(list.length) };
    // The first round of the warm session is a cold one; drop its spans too.
    const requests = requestSpans(run.spans);
    const roots = requests.filter((s) => !s.parent).sort((a, b) => a.start - b.start);
    const warmFrom = roots[list.length]?.start ?? 0;

    const startup = cold.flatMap((c) =>
        c.spans.filter((s) => s.name.startsWith("startup.")),
    );
    const coldSpans = cold.flatMap((c) => requestSpans(c.spans));
    const warmSpans = requests.filter((s) => s.start >= warmFrom);
    const report = {
        coldRuns,
        warmRounds,
        startupReadyMs: { p50: percentile(plain, 50), runs: plain },
        startup: byRoute(startup.map((s) => ({ ...s, parent: null }))),
        cold: byComponent(coldSpans),
        warm: byComponent(warmSpans),
        warmRoutes: byRoute(warmSpans),
        paths: perPath(
            cold.flatMap((c) => c.timings),
            warm.timings,
        ),
    };
    console.log(
        `Start to first answer, telemetry off: p50 ${report.startupReadyMs.p50.toFixed(0)} ms (${coldRuns} runs)`,
    );
    console.log(
        table("STARTUP (nested; startup.registry holds the loads)", report.startup),
    );
    console.log(table("COLD, self time by component", report.cold));
    console.log(table("WARM, self time by component", report.warm));
    console.log(table("WARM, whole request by route", report.warmRoutes));
    console.log("\nBY PATH, as the client sees it");
    console.table(
        report.paths.map((p) => ({
            path: p.label,
            status: p.status,
            KB: Math.round(p.bytes / 1024),
            "cold ms": p.cold.toFixed(1),
            "warm p50": p.p50.toFixed(1),
            "warm p95": p.p95.toFixed(1),
        })),
    );
    const json = arg("json", "");
    if (json) await Bun.write(json, `${JSON.stringify(report, null, 2)}\n`);
} finally {
    await rm(dir, { recursive: true, force: true });
}
