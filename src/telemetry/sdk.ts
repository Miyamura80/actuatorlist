import { AsyncLocalStorage } from "node:async_hooks";
import {
    type Context,
    DiagLogLevel,
    ROOT_CONTEXT,
    type Span,
    SpanKind,
    SpanStatusCode,
    TraceFlags,
    diag,
    trace,
} from "@opentelemetry/api";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-proto";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import {
    type Resource,
    defaultResource,
    detectResources,
    envDetector,
    resourceFromAttributes,
} from "@opentelemetry/resources";
import {
    MeterProvider,
    type MetricReader,
    PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";
import {
    BatchSpanProcessor,
    ParentBasedSampler,
    type Sampler,
    type SpanExporter,
    type SpanProcessor,
    TraceIdRatioBasedSampler,
    TracerProvider,
} from "@opentelemetry/sdk-trace";
import { createInstruments } from "./metrics";
import { type RequestInfo, type TelemetryBackend, UNMATCHED_ROUTE } from "./span";

// OpenTelemetry backend for ./span.ts. Spans are created by hand: Node
// auto-instrumentation patches node:http, which Bun.serve does not use.

type Env = Record<string, string | undefined>;

const SHUTDOWN_LIMIT_MS = 3000;
const METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

interface BackendParts {
    serviceName: string;
    spanProcessors: SpanProcessor[];
    metricReaders: MetricReader[];
    env?: Env;
}

function resourceOf(serviceName: string, env: Env): Resource {
    const release = env.RAILWAY_GIT_COMMIT_SHA;
    return (
        defaultResource()
            .merge(
                resourceFromAttributes({
                    "service.name": serviceName,
                    "deployment.environment.name": env.DEV_ENV ?? "dev",
                    ...(release ? { "service.version": release } : {}),
                }),
            )
            // OTEL_SERVICE_NAME and OTEL_RESOURCE_ATTRIBUTES win.
            .merge(detectResources({ detectors: [envDetector] }))
    );
}

// OTEL_TRACES_SAMPLER_ARG as a share of requests to keep; default all.
function samplerOf(env: Env): Sampler | undefined {
    const ratio = Number.parseFloat(env.OTEL_TRACES_SAMPLER_ARG ?? "");
    if (!(ratio >= 0 && ratio < 1)) return undefined;
    return new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(ratio) });
}

// The caller's trace, only when OTEL_PROPAGATORS names tracecontext: that suits
// a proxy that starts the trace (Railway's edge). By default a visitor cannot
// choose trace ids or force sampling.
function parentOf(req: Request, trusted: boolean): Context {
    if (!trusted) return ROOT_CONTEXT;
    const m = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(
        req.headers.get("traceparent") ?? "",
    );
    const [, traceId, spanId, flags] = m ?? [];
    if (!traceId || !spanId || !flags) return ROOT_CONTEXT;
    return trace.setSpanContext(ROOT_CONTEXT, {
        traceId,
        spanId,
        traceFlags: Number.parseInt(flags, 16) & TraceFlags.SAMPLED,
        isRemote: true,
    });
}

// Only the error's class: its message can quote the request.
function fail(s: Span, err: unknown): void {
    s.setAttribute("error.type", err instanceof Error ? err.name : "unknown");
    s.setStatus({ code: SpanStatusCode.ERROR });
}

export function createBackend({
    serviceName,
    spanProcessors,
    metricReaders,
    env = process.env,
}: BackendParts): TelemetryBackend {
    const resource = resourceOf(serviceName, env);
    const tracerProvider = new TracerProvider({
        resource,
        spanProcessors,
        sampler: samplerOf(env),
    });
    const meterProvider = new MeterProvider({ resource, readers: metricReaders });
    const tracer = tracerProvider.getTracer(serviceName);
    const instruments = createInstruments(meterProvider.getMeter(serviceName));
    const active = new AsyncLocalStorage<Context>();
    const current = () => active.getStore() ?? ROOT_CONTEXT;
    const trustParent = (env.OTEL_PROPAGATORS ?? "").includes("tracecontext");

    // Run `fn` with `s` as the current span and end `s` when it settles.
    function within<T>(s: Span, parent: Context, fn: () => T): T {
        try {
            const result = active.run(trace.setSpan(parent, s), fn);
            if (!(result instanceof Promise)) {
                s.end();
                return result;
            }
            return result.then(
                (value) => {
                    s.end();
                    return value;
                },
                (err) => {
                    fail(s, err);
                    s.end();
                    throw err;
                },
            ) as T;
        } catch (err) {
            fail(s, err);
            s.end();
            throw err;
        }
    }

    return {
        span(name, fn, options) {
            const parent = current();
            return within(tracer.startSpan(name, options, parent), parent, fn);
        },
        record(name, startTime, endTime) {
            tracer.startSpan(name, { startTime }, current()).end(endTime);
        },
        annotate(attributes) {
            trace.getSpan(current())?.setAttributes(attributes);
        },
        request(req, handle) {
            const started = performance.now();
            const method = METHODS.has(req.method) ? req.method : "_OTHER";
            const info: RequestInfo = { route: UNMATCHED_ROUTE };
            const parent = parentOf(req, trustParent);
            const s = tracer.startSpan(method, { kind: SpanKind.SERVER }, parent);
            const finish = (status: number) => {
                s.updateName(`${method} ${info.route}`);
                s.setAttributes({
                    "http.request.method": method,
                    "http.route": info.route,
                    "http.response.status_code": status,
                });
                if (status >= 500) s.setStatus({ code: SpanStatusCode.ERROR });
                instruments.request(
                    method,
                    info.route,
                    status,
                    (performance.now() - started) / 1000,
                );
            };
            return within(s, parent, async () => {
                try {
                    const res = await handle(info);
                    finish(res.status);
                    return res;
                } catch (err) {
                    // Bun answers a throwing handler with a 500.
                    finish(500);
                    throw err;
                }
            });
        },
        async shutdown() {
            instruments.stop();
            await Promise.race([
                Promise.allSettled([
                    tracerProvider.shutdown(),
                    meterProvider.shutdown(),
                ]),
                Bun.sleep(SHUTDOWN_LIMIT_MS),
            ]);
        },
    };
}

export function batched(exporter: SpanExporter): SpanProcessor {
    // Bounded queue: when a collector is slow or down, new spans are dropped.
    return new BatchSpanProcessor({ exporter, maxQueueSize: 4096 });
}

// Say once that exporting fails; a dead collector must not fill the logs.
function warnOnce(): void {
    let warned = false;
    const warn = (message: string) => {
        if (warned) return;
        warned = true;
        console.warn(
            `[telemetry] export problem (reported once): ${String(message).slice(0, 200)}`,
        );
    };
    const quiet = () => {};
    diag.setLogger(
        { error: warn, warn, info: quiet, debug: quiet, verbose: quiet },
        { logLevel: DiagLogLevel.WARN, suppressOverrideMessage: true },
    );
}

// The exporters read endpoint, headers and timeout from the OTEL_* variables.
export function createOtlpBackend(serviceName: string): TelemetryBackend {
    const env = process.env;
    warnOnce();
    return createBackend({
        serviceName,
        spanProcessors:
            env.OTEL_TRACES_EXPORTER === "none"
                ? []
                : [batched(new OTLPTraceExporter())],
        metricReaders:
            env.OTEL_METRICS_EXPORTER === "none"
                ? []
                : [
                      new PeriodicExportingMetricReader({
                          exporter: new OTLPMetricExporter(),
                      }),
                  ],
    });
}
