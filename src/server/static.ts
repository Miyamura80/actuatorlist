import { normalize } from "node:path";
import type { BunFile } from "bun";

export const DIST_DIR = process.env.DIST_DIR ?? "frontend/dist";

// Vite puts a hash of the content in the name (index-C34ELvks.js), so a name's
// bytes never change and a browser never has to ask again. Everything else keeps
// its name when it changes.
const HASHED = /^\/assets\/[^/]+-[\w-]{8}\.[a-z0-9]+$/;

function cacheControl(path: string): string {
    if (HASHED.test(path)) return "public, max-age=31536000, immutable";
    // Built page fragments: like the pages, a new deploy shows at once.
    if (path.endsWith(".html")) return "no-cache";
    // As long as the pages that use these files; then a 304 while unchanged.
    return "public, max-age=300";
}

const etags = new Map<string, { stamp: string; etag: string }>();

// A hash of the content, because every deploy rewrites modification times. The
// file is read once, and again only if it changes on disk.
async function etagOf(file: BunFile): Promise<string> {
    const { mtimeMs, size } = await file.stat();
    const stamp = `${mtimeMs}:${size}`;
    const name = file.name ?? "";
    const known = etags.get(name);
    if (known?.stamp === stamp) return known.etag;
    const etag = `"${Bun.hash(await file.arrayBuffer()).toString(36)}"`;
    etags.set(name, { stamp, etag });
    return etag;
}

// The CDN marks an ETag weak (W/) when it compresses the body, so compare without the mark.
function matches(req: Request, etag: string): boolean {
    const asked = req.headers.get("if-none-match");
    if (asked === null) return false;
    return asked
        .split(",")
        .map((tag) => tag.trim().replace(/^W\//, ""))
        .some((tag) => tag === "*" || tag === etag);
}

// A file with its caching headers, or an empty 304 when the client has it already.
export async function fileResponse(
    req: Request,
    file: BunFile,
    headers: Record<string, string>,
): Promise<Response> {
    const etag = await etagOf(file);
    if (matches(req, etag))
        return new Response(null, { status: 304, headers: { ...headers, etag } });
    return new Response(file, { headers: { ...headers, etag } });
}

function acceptsBrotli(req: Request): boolean {
    return (req.headers.get("accept-encoding") ?? "").split(",").some((part) => {
        const [name, ...params] = part.split(";").map((s) => s.trim().toLowerCase());
        return name === "br" && !params.some((q) => /^q=0(\.0*)?$/.test(q));
    });
}

// Serve a built asset from DIST_DIR, or null when there is none.
export async function serveAsset(req: Request): Promise<Response | null> {
    const safe = normalize(new URL(req.url).pathname).replace(/^(\.\.[/\\])+/, "");
    const path = safe === "/" ? "/index.html" : safe;
    const file = Bun.file(`${DIST_DIR}${path}`);
    if (!(await file.exists())) return null;
    const headers = { "cache-control": cacheControl(path) };
    if (!/^\/assets\/.*\.(js|css)$/.test(path)) return fileResponse(req, file, headers);
    // Written by frontend/scripts/compress-assets.ts. A range counts bytes of the plain file.
    const packed = Bun.file(`${DIST_DIR}${path}.br`);
    const varied = { ...headers, vary: "Accept-Encoding" };
    if (!acceptsBrotli(req) || req.headers.has("range") || !(await packed.exists()))
        return fileResponse(req, file, varied);
    return fileResponse(req, packed, {
        ...varied,
        "content-type": file.type,
        "content-encoding": "br",
    });
}
