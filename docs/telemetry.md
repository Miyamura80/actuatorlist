# Telemetry and profiling

The server can send OpenTelemetry traces and metrics. It is off by default: with
`OTEL_EXPORTER_OTLP_ENDPOINT` unset, the SDK is never loaded and each span call is
one null check. No telemetry is collected in visitors' browsers.

## Turn it on

Set these on the server and restart it. They are the standard OpenTelemetry names.

| Variable | Needed | Meaning |
|---|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | yes | OTLP/HTTP base URL. `/v1/traces` and `/v1/metrics` are added to it. |
| `OTEL_EXPORTER_OTLP_HEADERS` | usually | Credentials, as `key=value` pairs. A secret. |
| `OTEL_METRICS_EXPORTER=none` | for a traces-only receiver | Stops metrics. `OTEL_TRACES_EXPORTER=none` stops traces. |
| `OTEL_TRACES_SAMPLER_ARG` | no | Share of requests to trace, 0 to 1. Default 1. |
| `OTEL_PROPAGATORS=tracecontext` | no | Join the trace of the proxy in front. Off by default, so a visitor cannot choose trace ids. |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | no | Override the service name, add resource attributes. |
| `OTEL_SDK_DISABLED=true` | no | Turns everything off. |

The exporter speaks OTLP over HTTP with protobuf only (not gRPC). A slow or dead
collector cannot slow a request: spans go through a bounded queue and are dropped
when it is full. The first export problem is logged once.

## What is recorded

One root span per request, named by method and route pattern (`GET /actuators/:id`,
`GET static:/assets`, `GET unmatched`), with these children:

| Span | Covers |
|---|---|
| `router.match`, `route <module>`, `hook <module>` | Routing, and each module in `src/server/routes/` |
| `static.lookup` | Finding a built file (sending its bytes happens later, outside the span) |
| `html.render`, `html.page_markdown`, `html.markdown_to_html`, `html.rewrite`, `html.measurement`, `jsonld.build` | HTML pages |
| `markdown.render` | Markdown twins |
| `api <operation id>` | REST API |
| `mcp.build_server`, `mcp.tool <name>` | MCP |
| `not_found.render` | 404 pages |
| `server.startup`, `startup.*` | Start of the process, once |
| `price.*` | The weekly price collector (`scripts/price-snapshot/snapshot.ts`) |

Metrics: `http.server.request.count`, `http.server.request.errors` (5xx),
`http.server.request.duration`, `process.memory.usage`, `process.heap.used` and
`nodejs.eventloop.delay.max`.

The server does not compress responses (the CDN does), so there is no compression span.

## Privacy

IP addresses, user agents, URLs, query strings, search text, cookies, MCP arguments
and error messages are never recorded. `SpanAttributes` in `src/telemetry/span.ts` is a
closed list of attribute names, so adding one is a type change that shows in review.
Values must come from a fixed set in the code. `tests/telemetry/` sends marked
requests and checks that none of the marks comes out.

## Add a span

```typescript
import { span } from "@/telemetry/span";

const body = span("markdown.render", () => pageMarkdown(page));
```

It works for sync and async functions, and returns what the function returns.

## Profile locally

```sh
bun run build
make profile         # server time by component, cold and warm
make profile_pages   # page load in Chromium, desktop and throttled phone
```

`make profile` starts the built server several times. Cold is the first request for
each path in a new process, warm is the median of 30 rounds in one process. The time
of a component is its self time: its span minus the spans inside it.

`make profile_pages` needs Chromium (`CHROME_PATH` picks the binary). It puts a gzip
proxy in front of the server, as production has a CDN, and blocks third-party hosts, so
web fonts are not counted. Headless Chromium draws WebGL on the CPU: read 3D timings and
the blocking time of pages with a live scene as an upper bound, or drop the scene with
`--block=Stage-`.

Run both against local builds only, on an idle machine.
