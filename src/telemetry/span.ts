// The tracing calls the rest of the code uses. This file imports nothing: with
// telemetry off (no OTEL_EXPORTER_OTLP_ENDPOINT) there is no backend, so each
// call is one null check and the OpenTelemetry packages are never loaded.
// ./sdk.ts installs the backend.

// Every attribute a span may carry. The list is closed on purpose: a request's
// URL, query, headers, IP address, search text and MCP arguments have no key
// here, so recording one is a type error. Values must come from a fixed set
// (a module name, a route pattern, an operation id), never from the request.
export type SpanAttributes = Partial<
    Record<
        | "app.module"
        | "app.operation"
        | "app.format"
        | "app.page.kind"
        | "http.route"
        | "price.outcome",
        string
    >
>;

export interface SpanOptions {
    attributes?: SpanAttributes;
    // Epoch milliseconds, for work that began before the span could be opened.
    startTime?: number;
}

// What the pipeline learns about a request while answering it.
export interface RequestInfo {
    // Route pattern ("/actuators/:id"), "static:/assets" or "unmatched".
    route: string;
}

export interface TelemetryBackend {
    span<T>(name: string, fn: () => T, options?: SpanOptions): T;
    record(name: string, startTime: number, endTime: number): void;
    annotate(attributes: SpanAttributes): void;
    request(
        req: Request,
        handle: (info: RequestInfo) => Promise<Response>,
    ): Promise<Response>;
    shutdown(): Promise<void>;
}

let backend: TelemetryBackend | null = null;

export function setBackend(next: TelemetryBackend | null): void {
    backend = next;
}

export function telemetryActive(): boolean {
    return backend !== null;
}

// Run `fn` (sync or async) inside a child span of the current one. The span
// ends when `fn` returns, or when the promise it returns settles.
export function span<T>(name: string, fn: () => T, options?: SpanOptions): T {
    return backend ? backend.span(name, fn, options) : fn();
}

// Add a finished child span for work that was timed by hand.
export function recordSpan(name: string, startTime: number, endTime: number): void {
    backend?.record(name, startTime, endTime);
}

// Add attributes to the current span.
export function annotate(attributes: SpanAttributes): void {
    backend?.annotate(attributes);
}

// Root span and request metrics around one HTTP request.
export function traceRequest(
    req: Request,
    handle: (info: RequestInfo) => Promise<Response>,
): Promise<Response> {
    return backend ? backend.request(req, handle) : handle({ route: UNMATCHED_ROUTE });
}

export const UNMATCHED_ROUTE = "unmatched";

// Flush and stop. Safe to call when telemetry is off.
export async function stopTelemetry(): Promise<void> {
    const current = backend;
    backend = null;
    await current?.shutdown();
}
