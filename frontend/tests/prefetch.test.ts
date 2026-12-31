import "./happydom";
import { afterAll, beforeAll, expect, spyOn, test } from "bun:test";
import { prefetchPages } from "../src/lib/prefetch";

const FILES = {
    people: { js: ["/assets/People-1.js", "/assets/shared-1.js"], css: ["/assets/People-1.css"] },
    prices: { js: ["/assets/Prices-1.js", "/assets/shared-1.js"], css: [] },
    trends: { js: ["/assets/Trends-1.js"], css: [] },
};
let fetched: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;
const nav = document.createElement("nav");
// Keeps the events from the listeners that pages mounted by other tests left
// on the document.
const frame = document.createElement("div");
for (const type of ["pointerover", "focusin", "touchstart"]) frame.addEventListener(type, (e) => e.stopPropagation());
frame.append(nav);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Links where the browser supports prefetch, plain requests where it does not.
const hinted = () => [
    ...[...document.querySelectorAll<HTMLLinkElement>('link[rel="prefetch"]')].map((l) => l.getAttribute("href")!),
    ...fetched.mock.calls.map(([url]) => String(url)).filter((url) => url.startsWith("/assets/")),
];
const link = (href: string) => nav.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)!;
const over = (href: string) => link(href).firstElementChild!.dispatchEvent(new Event("pointerover", { bubbles: true }));

beforeAll(() => {
    fetched = spyOn(globalThis, "fetch").mockImplementation((async () => Response.json(FILES)) as unknown as typeof fetch);
    nav.innerHTML = ["/people", "/prices", "/trends", "/#tradeoff", "https://example.com/people", "/people.md"]
        .map((href) => `<a href="${href}"><b>x</b></a>`)
        .join("");
    document.body.append(frame);
    prefetchPages(nav);
});
afterAll(() => {
    fetched.mockRestore();
    frame.remove();
    for (const el of document.querySelectorAll('link[rel="prefetch"], script[type="speculationrules"]')) el.remove();
});

test("nothing is fetched until a visitor points at a link", () => {
    expect(fetched).not.toHaveBeenCalled();
});

test("a link the pointer only crosses, or that is not another page, fetches nothing", async () => {
    over("/people");
    for (const href of ["/#tradeoff", "https://example.com/people", "/people.md"]) over(href);
    await wait(120);
    expect(fetched).not.toHaveBeenCalled();
});

test("resting on a link fetches that page's files", async () => {
    over("/people");
    await wait(120);
    expect(hinted().sort()).toEqual(["/assets/People-1.css", "/assets/People-1.js", "/assets/shared-1.js"]);
});

test("keyboard focus counts, and shared files are asked for once", async () => {
    link("/prices").dispatchEvent(new Event("focusin", { bubbles: true }));
    await wait(120);
    expect(hinted().filter((f) => f === "/assets/shared-1.js")).toHaveLength(1);
    expect(hinted()).toContain("/assets/Prices-1.js");
});

test("a touch does not wait", async () => {
    link("/trends").dispatchEvent(new Event("touchstart", { bubbles: true }));
    await wait(10);
    expect(hinted()).toContain("/assets/Trends-1.js");
});

test("one page at a time opens ahead of the click, the last one pointed at", async () => {
    const supports = HTMLScriptElement.supports;
    HTMLScriptElement.supports = () => true;
    try {
        for (const href of ["/people", "/prices", "/people"]) {
            over(href);
            await wait(120);
            const rules = [...document.querySelectorAll('script[type="speculationrules"]')].map((el) => JSON.parse(el.textContent ?? ""));
            expect(rules).toEqual([{ prefetch: [{ urls: [href] }], prerender: [{ urls: [href] }] }]);
        }
    } finally {
        HTMLScriptElement.supports = supports;
    }
});
