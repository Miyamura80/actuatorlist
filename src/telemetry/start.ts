import { setBackend, stopTelemetry, telemetryActive } from "./span";

// Turns telemetry on when the standard OTEL_EXPORTER_OTLP_ENDPOINT is set. The
// SDK is imported only then, so an unconfigured server loads none of it.
// Setup, variables and privacy rules: docs/telemetry.md.

export function telemetryWanted(env = process.env): boolean {
    return (
        Boolean(env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()) &&
        env.OTEL_SDK_DISABLED?.toLowerCase() !== "true"
    );
}

export async function startTelemetry(serviceName: string): Promise<void> {
    if (telemetryActive() || !telemetryWanted()) return;
    try {
        const { createOtlpBackend } = await import("./sdk");
        setBackend(createOtlpBackend(serviceName));
    } catch (err) {
        // A bad exporter setting must never stop the site from starting.
        console.warn("[telemetry] disabled, setup failed:", String(err));
    }
}

// Send what is buffered before the process ends. Registered only when
// telemetry is on, so the default signal behaviour is untouched otherwise.
export function flushOnSignals(): void {
    if (!telemetryActive()) return;
    for (const [signal, number] of [
        ["SIGTERM", 15],
        ["SIGINT", 2],
    ] as const) {
        process.once(signal, () => {
            stopTelemetry().finally(() => process.exit(128 + number));
        });
    }
}
