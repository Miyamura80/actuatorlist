import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import type { PageKey } from "../../src/page-routes";
import { PAGE_MODULES } from "../page-chunks";

// The 3D kit's bundle contract: three.js, R3F and the part library ship only
// in lazy chunks under 250 KB gzipped, and the entry chunk every page loads
// carries none of it. The same build checks the shared entry's own budget and
// the per-page file list the server preloads.

const BUDGET = 250 * 1024;
// The entry is about 69 KB: React, the page table and the closed palette.
const ENTRY_BUDGET = 85 * 1024;
const out = mkdtempSync(join(tmpdir(), "x3-bundle-"));
let chunks: Map<string, string>;
let entry: string;
let pages: Record<PageKey, { js: string[]; css: string[] }>;

beforeAll(async () => {
    const build = Bun.spawn(
        [process.execPath, "node_modules/vite/bin/vite.js", "build", "--outDir", out, "--emptyOutDir", "--logLevel", "error"],
        { cwd: `${import.meta.dir}/..`, stdout: "pipe", stderr: "pipe", env: { ...process.env, NODE_ENV: "production" } },
    );
    const [stderr, exit] = await Promise.all([new Response(build.stderr).text(), build.exited]);
    if (exit !== 0) throw new Error(stderr);
    const assets = join(out, "assets");
    chunks = new Map(
        readdirSync(assets)
            .filter((f) => f.endsWith(".js"))
            .map((f) => [f, readFileSync(join(assets, f), "utf8")]),
    );
    const html = readFileSync(join(out, "index.html"), "utf8");
    const src = /<script[^>]+src="\/assets\/([^"]+\.js)"/.exec(html)?.[1];
    if (!src) throw new Error("no entry script in index.html");
    entry = src;
    pages = JSON.parse(readFileSync(join(out, "page-chunks.json"), "utf8"));
}, 180_000);

afterAll(() => rmSync(out, { recursive: true, force: true }));

const gz = (code: string) => gzipSync(code).length;

// Chunks that hold the renderer, plus every chunk that statically imports one
// of them (the canvases and the part library). Pages that only lazy-load the
// kit with import("./x.js") are not part of the 3D budget.
function threeChunks(): string[] {
    const set = new Set([...chunks].filter(([, c]) => c.includes("WebGLRenderer")).map(([f]) => f));
    const imports = (code: string, dep: string) => code.includes(`from"./${dep}"`) || code.includes(`import"./${dep}"`);
    let grew = true;
    while (grew) {
        grew = false;
        for (const [f, code] of chunks) {
            if (f === entry || set.has(f)) continue;
            if ([...set].some((dep) => imports(code, dep))) {
                set.add(f);
                grew = true;
            }
        }
    }
    return [...set];
}

test("the entry chunk carries no three.js and no kit code", () => {
    const code = chunks.get(entry) ?? "";
    expect(code.length).toBeGreaterThan(0);
    expect(code.includes("WebGLRenderer")).toBe(false);
    expect(code.includes("lamination-stack")).toBe(false);
    expect(code.includes("x3-chip")).toBe(false);
    // The markers are real: the kit's own chunks do contain them.
    const rest = [...chunks].filter(([f]) => f !== entry).map(([, c]) => c).join("");
    expect(rest.includes("lamination-stack") && rest.includes("x3-chip")).toBe(true);
});

test("the lazy 3D chunks stay under 250 KB gzipped", () => {
    const three = threeChunks();
    expect(three.length).toBeGreaterThan(0);
    expect(three).not.toContain(entry);
    const total = three.reduce((n, f) => n + gz(chunks.get(f) ?? ""), 0);
    expect(total).toBeLessThanOrEqual(BUDGET);
});

// Static imports count: the browser loads them with the entry.
function withImports(file: string, seen = new Set<string>()): Set<string> {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const [, dep] of (chunks.get(file) ?? "").matchAll(/(?:from|import)"\.\/([^"]+\.js)"/g)) withImports(dep!, seen);
    return seen;
}

test("the code every page loads stays small", () => {
    const files = [...withImports(entry)];
    const total = files.reduce((n, f) => n + gz(chunks.get(f) ?? ""), 0);
    if (total > ENTRY_BUDGET) {
        throw new Error(
            `The shared entry is ${Math.round(total / 1024)} KB gzipped, over its ${ENTRY_BUDGET / 1024} KB budget. ` +
                "Every page downloads it. Something it imports (startup, the command palette, src/page-routes.ts) now pulls in a page or " +
                "catalog data: import paths from src/paths.ts, and load the rest with import().",
        );
    }
});

test("the shared entry holds no catalog data", () => {
    const code = [...withImports(entry)].map((f) => chunks.get(f)).join("");
    const rest = [...chunks.values()].join("");
    // An actuator, a robot and a supply-chain company.
    for (const id of ["cubemars-ak80-9", "unitree-g1", "harmonic-drive"]) {
        expect({ id, built: rest.includes(id) }).toEqual({ id, built: true });
        expect({ id, inEntry: code.includes(id) }).toEqual({ id, inEntry: false });
    }
});

test("page-chunks.json lists every file a page needs, and no other page's", () => {
    const shared = withImports(entry);
    expect(Object.keys(pages).sort()).toEqual(Object.keys(PAGE_MODULES).sort());
    for (const [page, { js, css }] of Object.entries(pages)) {
        const own = new Set(js.map((f) => f.replace("/assets/", "")));
        expect(own.size).toBeGreaterThan(0);
        for (const file of own) {
            expect(chunks.has(file)).toBe(true);
            for (const dep of withImports(file)) expect({ page, dep, listed: shared.has(dep) || own.has(dep) }).toEqual({ page, dep, listed: true });
        }
        for (const file of css) expect(readdirSync(join(out, "assets"))).toContain(file.replace("/assets/", ""));
    }
    expect(pages.people.js.some((f) => f.includes("Patents"))).toBe(false);
});

test("the build's page list names the modules src/pages.tsx loads", () => {
    const source = readFileSync(`${import.meta.dir}/../src/pages.tsx`, "utf8").replace("    home,\n", "").replace("const home =", "    home:");
    const loads = [...source.matchAll(/^ {4}(\w+):[^"]*?import\("\.\/([^"]+)"\)/gm)].map(([, page, module]) => [page!, `${module}.tsx`]);
    expect(Object.fromEntries(loads)).toEqual(PAGE_MODULES);
});
