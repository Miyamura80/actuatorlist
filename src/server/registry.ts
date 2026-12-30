import { join } from "node:path";
import { span } from "../telemetry/span";
import type { ResponseHook, Route, RouteModule } from "./types";

const ROUTES_DIR = join(import.meta.dir, "routes");

export interface Registry {
    routes: Route[];
    hooks: ResponseHook[];
}

// Auto-discover every module in src/server/routes/ (sorted, so order is
// deterministic). Adding an agent surface means adding a file there.
export async function loadRegistry(dir: string = ROUTES_DIR): Promise<Registry> {
    const files: string[] = [];
    for await (const f of new Bun.Glob("*.ts").scan({ cwd: dir })) {
        if (!f.endsWith(".test.ts")) files.push(f);
    }
    files.sort();
    const routes: Route[] = [];
    const hooks: ResponseHook[] = [];
    for (const f of files) {
        const name = f.replace(/\.ts$/, "");
        const mod = (await span(`startup.load ${name}`, () => import(join(dir, f)), {
            attributes: { "app.module": name },
        })) as RouteModule;
        routes.push(...(mod.routes ?? []).map((route) => tracedRoute(name, route)));
        hooks.push(...(mod.hooks ?? []).map((hook) => tracedHook(name, hook)));
    }
    return { routes, hooks };
}

// Each module's work shows up as its own span, named after its file.
function tracedRoute(module: string, route: Route): Route {
    const options = {
        attributes: { "app.module": module, "http.route": route.path },
    };
    return {
        ...route,
        handler: (req, params) =>
            span(`route ${module}`, () => route.handler(req, params), options),
    };
}

function tracedHook(module: string, hook: ResponseHook): ResponseHook {
    const options = { attributes: { "app.module": module } };
    return (req, res) => span(`hook ${module}`, () => hook(req, res), options);
}
