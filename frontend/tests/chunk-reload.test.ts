import "./happydom";
import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { loadChunk } from "../src/lib/chunk-reload";

const missing = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module"));
const PENDING = Symbol("pending");
// What a load came to shortly after: its value, its error, or still pending.
const outcome = (load: Promise<unknown>) =>
    Promise.race([load.catch((e: Error) => e), new Promise((r) => setTimeout(r, 5, PENDING))]);

let reload: ReturnType<typeof spyOn<Location, "reload">>;
let query: ReturnType<typeof spyOn<Document, "querySelector">>;
let entry: string;

beforeEach(() => {
    sessionStorage.clear();
    entry = "/assets/index-old.js";
    reload = spyOn(window.location, "reload").mockImplementation(() => {});
    // The entry script's address, without a script happy-dom would try to load.
    query = spyOn(document, "querySelector").mockImplementation((() => ({ src: entry })) as unknown as typeof document.querySelector);
});
afterEach(() => {
    reload.mockRestore();
    query.mockRestore();
    history.replaceState(null, "", "/");
});

// Replaces a getter on window or navigator while `run` runs.
async function withGetter(target: object, name: string, get: () => unknown, run: () => Promise<void>) {
    const own = Object.getOwnPropertyDescriptor(target, name);
    Object.defineProperty(target, name, { configurable: true, get });
    try {
        await run();
    } finally {
        if (own) Object.defineProperty(target, name, own);
        else delete (target as Record<string, unknown>)[name];
    }
}

test("a chunk that loads is passed through", async () => {
    expect(await loadChunk(async () => "page")).toBe("page");
    expect(reload).not.toHaveBeenCalled();
});

test("a missing chunk reloads the address once, then gives up", async () => {
    history.replaceState(null, "", "/people?q=a#b");
    expect(await outcome(loadChunk(missing))).toBe(PENDING);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(location.pathname + location.search + location.hash).toBe("/people?q=a#b");
    // The page came back with the same build and the chunk is still missing.
    for (let i = 0; i < 3; i++) expect(await outcome(loadChunk(missing))).toBeInstanceOf(TypeError);
    expect(reload).toHaveBeenCalledTimes(1);
});

test("another page, or the next build, may reload again", async () => {
    await outcome(loadChunk(missing));
    history.replaceState(null, "", "/prices");
    await outcome(loadChunk(missing));
    expect(reload).toHaveBeenCalledTimes(2);
    entry = "/assets/index-new.js";
    await outcome(loadChunk(missing));
    expect(reload).toHaveBeenCalledTimes(3);
});

test("it never reloads offline, or where it cannot remember having done so", async () => {
    const givesUp = async () => expect(await outcome(loadChunk(missing))).toBeInstanceOf(TypeError);
    await withGetter(navigator, "onLine", () => false, givesUp);
    const blocked = () => {
        throw new Error("blocked");
    };
    await withGetter(window, "sessionStorage", blocked, givesUp);
    expect(reload).not.toHaveBeenCalled();
});
