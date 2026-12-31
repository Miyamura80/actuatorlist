import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { stylesReady } from "../src/lib/styles-ready";

const settled = (p: Promise<unknown>) =>
    Promise.race([p.then(() => true), new Promise<boolean>((r) => setTimeout(() => r(false), 20))]);
// Not connected to a server: the test fires the events itself.
function pageCss(): HTMLLinkElement {
    const link = document.createElement("link");
    link.setAttribute("data-page-css", "");
    document.head.append(link);
    return link;
}

afterEach(() => {
    for (const el of document.querySelectorAll("link[data-page-css]")) el.remove();
});

test("a stylesheet still on its way holds the app back until it fails or arrives", async () => {
    const link = pageCss();
    const ready = stylesReady();
    expect(await settled(ready)).toBe(false);
    link.dispatchEvent(new Event("error"));
    expect(await settled(ready)).toBe(true);
});

test("a stylesheet that failed before the app started does not hold it back", async () => {
    pageCss().dataset.failed = "";
    expect(await settled(stylesReady())).toBe(true);
});
