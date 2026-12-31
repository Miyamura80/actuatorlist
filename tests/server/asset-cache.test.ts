import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { get } from "./agent-helpers";

// A real server over a small build, in its own process because DIST_DIR is read
// once at import. Going over HTTP checks HEAD, 304 and ranges as clients see them.
let dist = "";
let origin = "";
let server: Bun.Subprocess<"ignore", "pipe", "inherit">;

const HASHED = [
    "/assets/index-C34ELvks.js",
    "/assets/index-BEyNrAlg.css",
    "/assets/Patents-B_sGHAz5.js",
    "/assets/StageShareBar-D4-S3WjC.js",
];
const NAMED = [
    "/favicon.svg",
    "/robot-images/1x-neo.webp",
    "/robot-models/arm-assembly.bin",
    // In /assets/ or shaped like a hash, but not both.
    "/assets/logo.svg",
    "/logos/brand-C34ELvks.svg",
];

beforeAll(async () => {
    dist = await mkdtemp(join(tmpdir(), "asset-cache-"));
    for (const path of [...HASHED, ...NAMED, "/actuators.html", "/measurement.js"]) {
        await mkdir(join(dist, path, ".."), { recursive: true });
        await writeFile(join(dist, path), `content of ${path}`);
    }
    await writeFile(
        join(dist, `${HASHED[0]}.br`),
        brotliCompressSync(`content of ${HASHED[0]}`),
    );
    server = Bun.spawn(
        [
            process.execPath,
            "-e",
            `import { createHandler } from "./src/server/app.ts";
             import { loadRegistry } from "./src/server/registry.ts";
             const s = Bun.serve({ port: 0, fetch: createHandler(await loadRegistry()) });
             console.log(s.port);`,
        ],
        {
            env: { ...process.env, DIST_DIR: dist },
            stdin: "ignore",
            stdout: "pipe",
            stderr: "inherit",
        },
    );
    const { value } = await server.stdout.getReader().read();
    origin = `http://127.0.0.1:${new TextDecoder().decode(value).trim()}`;
}, 30_000);

afterAll(async () => {
    server.kill();
    await rm(dist, { recursive: true, force: true });
});

const ask = (path: string, headers: Record<string, string> = {}, method = "GET") =>
    fetch(origin + path, { headers, method });
const cache = (res: Response) => res.headers.get("cache-control");

describe("static file caching", () => {
    test("files with a content hash in their name are kept for a year", async () => {
        for (const path of HASHED) {
            const res = await ask(path);
            expect(res.status, path).toBe(200);
            expect(cache(res), path).toBe("public, max-age=31536000, immutable");
        }
    });

    test("files that keep their name are checked again after five minutes", async () => {
        for (const path of NAMED)
            expect(cache(await ask(path)), path).toBe("public, max-age=300");
    });

    // The rule goes by name, so nothing hand-named may be copied into /assets/.
    test("no hand-named file is published under /assets/", async () => {
        expect(await readdir("frontend/public")).not.toContain("assets");
    });

    test("an unchanged file answers 304 with no body, for GET and HEAD", async () => {
        for (const path of [
            HASHED[0],
            NAMED[0],
            "/measurement.js",
            "/actuators.html",
        ] as string[]) {
            const first = await ask(path);
            const etag = first.headers.get("etag") ?? "";
            expect(etag, path).toMatch(/^"\w+"$/);
            for (const method of ["GET", "HEAD"])
                for (const tag of [etag, `W/${etag}`, `"other", ${etag}`, "*"]) {
                    const again = await ask(path, { "if-none-match": tag }, method);
                    expect(again.status, `${method} ${path} ${tag}`).toBe(304);
                    expect(await again.text()).toBe("");
                    expect(again.headers.get("etag")).toBe(etag);
                    expect(cache(again)).toBe(cache(first));
                }
        }
    });

    test("another version's ETag gets the whole file", async () => {
        const res = await ask("/favicon.svg", { "if-none-match": '"other"' });
        expect(res.status).toBe(200);
        expect(await res.text()).toBe("content of /favicon.svg");
    });

    test("HEAD answers like GET, without the body", async () => {
        for (const path of [HASHED[0], NAMED[1]] as string[]) {
            const [get, head] = [await ask(path), await ask(path, {}, "HEAD")];
            expect(head.status).toBe(200);
            expect(await head.text()).toBe("");
            for (const name of [
                "cache-control",
                "etag",
                "content-type",
                "content-length",
            ])
                expect(head.headers.get(name), name).toBe(get.headers.get(name));
        }
    });

    test("a changed file gets a new ETag; a rewrite of the same content does not", async () => {
        const path = "/robot-images/1x-neo.webp";
        const before = (await ask(path)).headers.get("etag") ?? "";
        await Bun.sleep(5);
        await writeFile(join(dist, path), `content of ${path}`);
        expect((await ask(path)).headers.get("etag")).toBe(before);
        await writeFile(join(dist, path), "a new photo");
        const changed = await ask(path, { "if-none-match": before });
        expect(changed.status).toBe(200);
        expect(await changed.text()).toBe("a new photo");
        expect(changed.headers.get("etag")).not.toBe(before);
    });

    test("a script goes out as brotli only to a client that takes it", async () => {
        const path = HASHED[0] as string;
        const get = (accept: string, more: Record<string, string> = {}) =>
            ask(path, { "accept-encoding": accept, ...more });
        const [plain, packed] = [await get("gzip"), await get("gzip, br")];
        expect(packed.headers.get("content-encoding")).toBe("br");
        expect(packed.headers.get("content-type")).toBe(
            plain.headers.get("content-type"),
        );
        expect(packed.headers.get("etag")).not.toBe(plain.headers.get("etag"));
        for (const res of [
            plain,
            await get("br;q=0"),
            await get("br", { range: "bytes=0-" }),
        ])
            expect(res.headers.get("content-encoding")).toBeNull();
        for (const res of [plain, packed]) {
            expect(await res.text()).toBe(`content of ${path}`);
            expect(res.headers.get("vary")).toBe("Accept-Encoding");
        }
        // No .br next to it.
        const other = await ask(HASHED[1] as string, { "accept-encoding": "br" });
        expect(other.headers.get("content-encoding")).toBeNull();
        expect(await other.text()).toBe(`content of ${HASHED[1]}`);
    });

    test("a missing file is a 404 that no cache keeps", async () => {
        for (const path of ["/assets/index-00000000.js", "/robot-images/none.webp"])
            for (const method of ["GET", "HEAD"]) {
                const res = await ask(path, { "if-none-match": "*" }, method);
                expect(res.status, `${method} ${path}`).toBe(404);
                expect(cache(res)).toBe("no-store");
                expect(res.headers.get("etag")).toBeNull();
            }
    });

    test("built HTML and the analytics script are checked on every load", async () => {
        expect(cache(await ask("/actuators.html"))).toBe("no-cache");
        expect(cache(await ask("/measurement.js"))).toBe("no-cache");
    });
});

test("pages, markdown twins and the API are cached no longer than before", async () => {
    for (const path of [
        "/",
        "/actuators",
        "/actuators/cubemars-ak80-9",
        "/actuators.md",
        "/llms.txt",
        "/api/v1/actuators",
        "/no-such-page",
    ]) {
        const value = cache(await get(path)) ?? "";
        const seconds = Number(/max-age=(\d+)/.exec(value)?.[1] ?? 0);
        expect(seconds, `${path}: ${value}`).toBeLessThanOrEqual(300);
        expect(value, path).not.toContain("immutable");
    }
});
