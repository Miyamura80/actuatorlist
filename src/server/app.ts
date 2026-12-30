import { normalize } from "node:path";
import {
    type RequestInfo,
    UNMATCHED_ROUTE,
    recordSpan,
    span,
    traceRequest,
} from "../telemetry/span";
import { flushOnSignals, startTelemetry } from "../telemetry/start";
import { notFound } from "./agent/not-found";
import { type Registry, loadRegistry } from "./registry";
import { createRouter } from "./router";
import { serveAsset } from "./static";

export type FetchHandler = (req: Request) => Promise<Response>;

// Request pipeline: registered routes (in order, first non-null wins), then a
// built static asset, then a real 404. SPA paths are registered routes
// (routes/pages.ts), so an unknown path is never answered with the app shell.
// Response hooks run on every response.
export function createHandler(registry: Registry): FetchHandler {
    const match = createRouter(registry.routes);
    const resolve = async (req: Request, info: RequestInfo): Promise<Response> => {
        for (const { route, params } of span("router.match", () => match(req))) {
            // Set before the call, so a handler that throws is counted on its route.
            info.route = route.path;
            const res = await route.handler(req, params);
            if (res) return res;
        }
        info.route = UNMATCHED_ROUTE;
        if (req.method === "GET" || req.method === "HEAD") {
            const { pathname } = new URL(req.url);
            const asset = await span("static.lookup", () => serveAsset(pathname));
            if (asset) {
                info.route = staticRoute(pathname);
                return asset;
            }
        }
        return span("not_found.render", () => notFound(req));
    };
    return (req) =>
        traceRequest(req, async (info) => {
            let res = await resolve(req, info);
            for (const hook of registry.hooks) res = await hook(req, res);
            return res;
        });
}

// Telemetry label of a served file: its top folder. Only files that exist get
// here, so the set of labels is the set of folders in the build.
function staticRoute(pathname: string): string {
    const [, folder, ...rest] = normalize(pathname).split("/");
    return rest.length > 0 ? `static:/${folder}` : "static:/";
}

export async function startServer(port: number): Promise<void> {
    // Everything imported statically has loaded by now.
    const imported = Date.now();
    await startTelemetry("actuatorlist");
    flushOnSignals();
    await span(
        "server.startup",
        async () => {
            recordSpan("startup.static_imports", performance.timeOrigin, imported);
            recordSpan("startup.telemetry", imported, Date.now());
            const registry = await span("startup.registry", () => loadRegistry());
            const handler = span("startup.router", () => createHandler(registry));
            Bun.serve({ port, fetch: handler });
        },
        { startTime: performance.timeOrigin },
    );
}
