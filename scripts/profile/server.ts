import { startServer } from "@/server/app";
import { createBackend } from "@/telemetry/sdk";
import { setBackend } from "@/telemetry/span";
// The production server with spans kept in memory, for ./run.ts. Same start as
// scripts/serve_frontend.ts; spans are written to PROFILE_SPANS on SIGTERM.
import type { ReadableSpan, SpanProcessor } from "@opentelemetry/sdk-trace";
import type { SpanRow } from "./stats";

const out = process.env.PROFILE_SPANS;
if (!out) throw new Error("PROFILE_SPANS is not set; run `make profile`");

const ended: ReadableSpan[] = [];
const memory: SpanProcessor = {
    onStart() {},
    onEnd: (span) => void ended.push(span),
    forceFlush: async () => {},
    async shutdown() {
        const ms = ([s, ns]: [number, number]) => s * 1e3 + ns / 1e6;
        const rows = ended.map(
            (s): SpanRow => ({
                id: s.spanContext().spanId,
                parent: s.parentSpanContext?.spanId ?? null,
                name: s.name,
                start: ms(s.startTime),
                ms: ms(s.duration),
            }),
        );
        await Bun.write(out, JSON.stringify(rows));
    },
};

setBackend(
    createBackend({
        serviceName: "actuatorlist-profile",
        spanProcessors: [memory],
        metricReaders: [],
    }),
);
await startServer(Number(process.env.PORT));
