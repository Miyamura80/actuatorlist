import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
    AggregationTemporality,
    InMemoryMetricExporter,
    PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";
import {
    InMemorySpanExporter,
    type ReadableSpan,
    SimpleSpanProcessor,
    type SpanExporter,
} from "@opentelemetry/sdk-trace";
import { PoliteFetcher } from "../../scripts/price-snapshot/fetch";
import { createHandler } from "../../src/server/app";
import { loadRegistry } from "../../src/server/registry";
import { batched, createBackend } from "../../src/telemetry/sdk";
import {
    annotate,
    setBackend,
    span,
    stopTelemetry,
    telemetryActive,
} from "../../src/telemetry/span";
import { startTelemetry, telemetryWanted } from "../../src/telemetry/start";

const handler = createHandler(await loadRegistry());
let spans: InMemorySpanExporter;
let metrics: InMemoryMetricExporter;
let reader: PeriodicExportingMetricReader;

function install(env: Record<string, string> = {}) {
    // Fresh exporters: a shut-down one stops recording.
    spans = new InMemorySpanExporter();
    metrics = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
    reader = new PeriodicExportingMetricReader({ exporter: metrics });
    setBackend(
        createBackend({
            serviceName: "test",
            spanProcessors: [new SimpleSpanProcessor({ exporter: spans })],
            metricReaders: [reader],
            env,
        }),
    );
}

async function traced(path: string, init?: RequestInit): Promise<ReadableSpan[]> {
    spans.reset();
    const res = await handler(new Request(`http://localhost${path}`, init));
    await res.arrayBuffer();
    return spans.getFinishedSpans();
}

const names = (list: ReadableSpan[]) => list.map((s) => s.name);
const root = (list: ReadableSpan[]) => list.find((s) => !s.parentSpanContext);

function mcpCall(name: string, args: unknown): RequestInit {
    return {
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
    };
}

afterEach(stopTelemetry);

describe("telemetry off", () => {
    test("is wanted only with an endpoint, and never when the SDK is disabled", () => {
        expect(telemetryWanted({})).toBe(false);
        expect(telemetryWanted({ OTEL_EXPORTER_OTLP_ENDPOINT: " " })).toBe(false);
        const on = { OTEL_EXPORTER_OTLP_ENDPOINT: "http://localhost:4318" };
        expect(telemetryWanted(on)).toBe(true);
        expect(telemetryWanted({ ...on, OTEL_SDK_DISABLED: "true" })).toBe(false);
    });

    test("startTelemetry installs nothing and span() is a plain call", async () => {
        await startTelemetry("test");
        expect(telemetryActive()).toBe(false);
        const promise = Promise.resolve(1);
        expect(span("x", () => promise)).toBe(promise);
        expect(() => annotate({ "app.module": "x" })).not.toThrow();
    });

    test("an unconfigured server process never loads the SDK or adds signal handlers", async () => {
        const code = `
            import { startServer } from "./src/server/app";
            await startServer(0);
            const loaded = Object.keys(require.cache).filter((k) => k.includes("@opentelemetry"));
            console.log(JSON.stringify([loaded, process.listenerCount("SIGTERM")]));
            process.exit(0);`;
        const env = { ...process.env, OTEL_EXPORTER_OTLP_ENDPOINT: undefined };
        const child = Bun.spawn(["bun", "-e", code], { env, stdout: "pipe" });
        expect((await new Response(child.stdout).text()).trim()).toBe("[[],0]");
    });
});

describe("request spans", () => {
    beforeEach(() => install());

    test("a page has a root span named by route, with its parts as children", async () => {
        const list = await traced("/actuators/cubemars-ak80-9");
        const top = root(list);
        expect(top?.name).toBe("GET /actuators/:id");
        expect(top?.attributes).toEqual({
            "http.request.method": "GET",
            "http.route": "/actuators/:id",
            "http.response.status_code": 200,
        });
        for (const part of [
            "router.match",
            "route pages",
            "html.render",
            "html.page_markdown",
            "html.markdown_to_html",
            "html.rewrite",
            "jsonld.build",
            "hook link-headers",
        ])
            expect(names(list)).toContain(part);
        const byId = new Map(list.map((s) => [s.spanContext().spanId, s]));
        const rewrite = list.find((s) => s.name === "html.rewrite");
        const parent = byId.get(rewrite?.parentSpanContext?.spanId ?? "");
        expect(parent?.name).toBe("html.render");
        const traces = new Set(list.map((s) => s.spanContext().traceId));
        expect(traces.size).toBe(1);
    });

    test("markdown twins, API operations and MCP tools have their own spans", async () => {
        expect(names(await traced("/actuators.md"))).toContain("markdown.render");
        const api = await traced("/api/v1/actuators?limit=2");
        expect(root(api)?.name).toBe("GET /api/v1/actuators");
        expect(api.find((s) => s.name === "api list_actuators")?.attributes).toEqual({
            "app.operation": "list_actuators",
            "app.format": "json",
        });
        const mcp = await traced("/mcp", mcpCall("search_actuators", { limit: 1 }));
        expect(names(mcp)).toContain("mcp.build_server");
        expect(names(mcp)).toContain("mcp.tool search_actuators");
    });

    test("concurrent requests keep their spans apart", async () => {
        spans.reset();
        await Promise.all(
            ["/", "/actuators", "/healthz", "/api/v1/brands"].map((p) =>
                handler(new Request(`http://localhost${p}`)),
            ),
        );
        const list = spans.getFinishedSpans();
        const roots = list.filter((s) => !s.parentSpanContext);
        expect(roots).toHaveLength(4);
        const health = roots.find((s) => s.name === "GET /healthz");
        const own = list.filter(
            (s) => s.spanContext().traceId === health?.spanContext().traceId,
        );
        expect(names(own)).toContain("route health");
        expect(names(own)).not.toContain("html.render");
    });

    test("unknown paths and methods collapse to fixed names", async () => {
        expect(root(await traced("/secret-project-x"))?.name).toBe("GET unmatched");
        expect(root(await traced("/a/b/c.png"))?.name).toBe("GET unmatched");
        const odd = root(await traced("/nope", { method: "PURGE" }));
        expect(odd?.name).toBe("_OTHER unmatched");
    });

    test("a throwing handler is recorded by error class and still throws", async () => {
        const failing = createHandler({
            routes: [
                {
                    path: "/x",
                    handler: () => span("inner", () => fail()),
                },
            ],
            hooks: [],
        });
        const fail = (): Response => {
            throw new TypeError("token=hunter2");
        };
        spans.reset();
        await expect(failing(new Request("http://x/x"))).rejects.toThrow("hunter2");
        const list = spans.getFinishedSpans();
        expect(root(list)?.name).toBe("GET /x");
        expect(root(list)?.attributes["http.response.status_code"]).toBe(500);
        expect(root(list)?.attributes["error.type"]).toBe("TypeError");
        expect(dump(list)).not.toContain("hunter2");
    });
});

// Everything an exporter could send about these spans.
function dump(list: ReadableSpan[]): string {
    return JSON.stringify(
        list.map((s) => [
            s.name,
            s.attributes,
            s.events,
            s.links,
            s.status,
            s.resource.attributes,
        ]),
    );
}

describe("privacy", () => {
    test("no path, query, header, address, cookie or MCP argument is recorded", async () => {
        install();
        const headers = {
            "user-agent": "leak-agent/1.0",
            cookie: "sid=leak-cookie",
            "x-forwarded-for": "203.0.113.77",
            referer: "https://leak-referer.example/",
            authorization: "Bearer leak-token",
        };
        const all: ReadableSpan[] = [];
        for (const path of [
            "/leak-path?q=leak-query",
            "/actuators?q=leak-query",
            "/compare?compare=leak-query,cubemars-ak80-9",
            "/api/v1/actuators?q=leak-query",
            "/api/v1/actuators/leak-path",
            "/api/leak-path/x",
            "/leak-path.md",
            "/assets/leak-path.js",
        ])
            all.push(...(await traced(path, { headers })));
        const call = mcpCall("search_actuators", { query: "leak-argument" });
        all.push(
            ...(await traced("/mcp", {
                ...call,
                headers: { ...call.headers, ...headers },
            })),
        );
        all.push(...(await traced("/mcp", mcpCall("leak-tool", {}))));
        expect(all.length).toBeGreaterThan(20);
        await reader.forceFlush();
        const metricDump = JSON.stringify(
            metrics.getMetrics().map((m) => [m.resource.attributes, m.scopeMetrics]),
        );
        expect(metricDump).toContain("http.server.request.duration");
        for (const text of [dump(all), metricDump]) {
            expect(text).not.toContain("leak");
            expect(text).not.toContain("203.0.113");
        }
    });

    test("a caller's trace id is used only when OTEL_PROPAGATORS opts in", async () => {
        const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";
        const headers = { traceparent: `00-${traceId}-00f067aa0ba902b7-01` };
        install();
        const own = await traced("/healthz", { headers });
        expect(own[0]?.spanContext().traceId).not.toBe(traceId);
        await stopTelemetry();
        install({ OTEL_PROPAGATORS: "tracecontext" });
        const joined = await traced("/healthz", { headers });
        expect(joined[0]?.spanContext().traceId).toBe(traceId);
    });
});

describe("price collector", () => {
    test("waits and page requests are separate spans, without the shop's address", async () => {
        install();
        const fetcher = new PoliteFetcher({
            delayMs: 20,
            resolve: async () => ["93.184.216.34"],
            fetchImpl: async () => new Response(""),
        });
        await fetcher.get("https://leak-shop.example/p");
        const list = spans.getFinishedSpans();
        // robots.txt, then the page after the polite delay.
        expect(names(list)).toEqual(["price.http", "price.polite_wait", "price.http"]);
        expect(dump(list)).not.toContain("leak");
    });
});

describe("metrics", () => {
    test("requests, errors, duration, memory and event loop lag", async () => {
        install();
        await handler(new Request("http://localhost/healthz"));
        await reader.forceFlush();
        const found = metrics
            .getMetrics()
            .flatMap((m) => m.scopeMetrics)
            .flatMap((s) => s.metrics)
            .map((m) => m.descriptor.name);
        for (const name of [
            "http.server.request.count",
            "http.server.request.duration",
            "process.memory.usage",
            "process.heap.used",
            "nodejs.eventloop.delay.max",
        ])
            expect(found).toContain(name);
    });
});

describe("a broken exporter", () => {
    const broken: Record<string, SpanExporter> = {
        throws: {
            export() {
                throw new Error("exporter down");
            },
            shutdown: () => Promise.reject(new Error("exporter down")),
        },
        hangs: {
            export() {},
            shutdown: () => new Promise(() => {}),
        },
    };
    for (const [name, exporter] of Object.entries(broken)) {
        test(`that ${name} never affects a response, and shutdown is bounded`, async () => {
            setBackend(
                createBackend({
                    serviceName: "test",
                    spanProcessors: [batched(exporter)],
                    metricReaders: [],
                }),
            );
            // More than one export batch (512 spans).
            for (let i = 0; i < 300; i++) {
                const res = await handler(new Request("http://localhost/healthz"));
                expect(res.status).toBe(200);
            }
            const started = performance.now();
            await stopTelemetry();
            expect(performance.now() - started).toBeLessThan(4000);
        }, 10_000);
    }
});

describe("the server process", () => {
    async function run(endpoint: string, extra: Record<string, string> = {}) {
        const probe = Bun.serve({ port: 0, fetch: () => new Response() });
        const port = String(probe.port);
        probe.stop(true);
        const env = {
            ...process.env,
            PORT: port,
            OTEL_EXPORTER_OTLP_ENDPOINT: endpoint,
            ...extra,
        };
        const child = Bun.spawn(["bun", "run", "scripts/serve_frontend.ts"], {
            env,
            stdout: "ignore",
            stderr: "pipe",
        });
        const get = async (path: string) => {
            for (let i = 0; i < 200; i++) {
                try {
                    return (await fetch(`http://localhost:${port}${path}`)).status;
                } catch {
                    await Bun.sleep(50);
                }
            }
            throw new Error("server did not start");
        };
        const status = await get("/healthz");
        child.kill("SIGTERM");
        return { status, code: await child.exited, child };
    }

    test("exports over OTLP and flushes on SIGTERM", async () => {
        const got: string[] = [];
        const collector = Bun.serve({
            port: 0,
            async fetch(req) {
                const body = Buffer.from(await req.arrayBuffer()).toString("latin1");
                got.push(`${new URL(req.url).pathname} ${body}`);
                return new Response();
            },
        });
        const run1 = await run(`http://localhost:${collector.port}`);
        collector.stop(true);
        expect(run1.status).toBe(200);
        expect(run1.code).toBe(143);
        const traces = got.filter((g) => g.startsWith("/v1/traces")).join();
        expect(traces).toContain("server.startup");
        expect(traces).toContain("GET /healthz");
        expect(got.some((g) => g.startsWith("/v1/metrics"))).toBe(true);
    }, 30_000);

    test("serves normally with a dead or malformed endpoint", async () => {
        for (const endpoint of ["http://127.0.0.1:1", "not a url"]) {
            const { status, code } = await run(endpoint);
            expect(status).toBe(200);
            expect(code).toBe(143);
        }
    }, 30_000);
});
