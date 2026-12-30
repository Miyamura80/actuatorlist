import { monitorEventLoopDelay } from "node:perf_hooks";
import type { Meter } from "@opentelemetry/api";

// Request count, duration and errors, plus process memory and event loop lag.

// Seconds. Most answers here take a few milliseconds.
const DURATION_BUCKETS = [
    0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5,
];

const LAG_RESOLUTION_MS = 20;

export function createInstruments(meter: Meter) {
    const requests = meter.createCounter("http.server.request.count", {
        unit: "{request}",
        description: "HTTP requests answered",
    });
    const errors = meter.createCounter("http.server.request.errors", {
        unit: "{request}",
        description: "HTTP requests answered with a 5xx status",
    });
    const duration = meter.createHistogram("http.server.request.duration", {
        unit: "s",
        description: "Time to produce the response, body streaming excluded",
        advice: { explicitBucketBoundaries: DURATION_BUCKETS },
    });
    meter
        .createObservableGauge("process.memory.usage", { unit: "By" })
        .addCallback((result) => result.observe(process.memoryUsage.rss()));
    meter
        .createObservableGauge("process.heap.used", { unit: "By" })
        .addCallback((result) => result.observe(process.memoryUsage().heapUsed));

    // Lag since the last collection.
    const lag = monitorEventLoopDelay({ resolution: LAG_RESOLUTION_MS });
    lag.enable();
    meter
        .createObservableGauge("nodejs.eventloop.delay.max", {
            unit: "s",
            description: "Longest event loop delay since the last export",
        })
        .addCallback((result) => {
            result.observe(lag.max / 1e9);
            lag.reset();
        });

    return {
        request(method: string, route: string, status: number, seconds: number) {
            const attributes = {
                "http.request.method": method,
                "http.route": route,
                "http.response.status_code": status,
            };
            requests.add(1, attributes);
            if (status >= 500) errors.add(1, attributes);
            duration.record(seconds, attributes);
        },
        stop() {
            lag.disable();
        },
    };
}
