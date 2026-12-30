import { DIST_DIR, fileResponse } from "../static";
import type { Route } from "../types";

// Docker ships Vite's dist; bare checkouts have only the checked-in public asset.
// Browsers check it on every load, so a privacy fix is never held back by a cache.
export async function measurementAsset(
    req: Request,
    dist = DIST_DIR,
    publicDir = "frontend/public",
) {
    const built = Bun.file(`${dist}/measurement.js`);
    const file = (await built.exists())
        ? built
        : Bun.file(`${publicDir}/measurement.js`);
    return fileResponse(req, file, {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "no-cache",
    });
}

export const routes: Route[] = [
    { method: "GET", path: "/measurement.js", handler: (req) => measurementAsset(req) },
];
