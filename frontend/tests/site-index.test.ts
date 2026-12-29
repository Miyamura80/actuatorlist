import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { SITE_INDEX_SCRIPT } from "../../src/server/agent/site-index/script";

afterEach(() => {
    document.body.innerHTML = "";
});

const row = (path: string, title: string, desc: string) =>
    `<li><a href="${path}"><span class="si-path">${path}</span><span class="si-title">${title}</span><span class="si-desc">${desc}</span></a></li>`;

// The markup of src/server/agent/site-index/render.ts, two folders and a section.
function mount() {
    document.body.innerHTML = `<div class="site-index">
        <div class="si-bar"><input type="search" hidden><span class="si-total">5 pages</span></div>
        <p class="si-empty" hidden></p><div class="si-actions" hidden><button type="button">Expand all</button></div>
        <details id="metals" data-group><summary><span data-count>2</span></summary><ul>${row("/metals", "Magnet metals", "Where neodymium comes from")}${row("/metals/japan", "Magnet metals: Japan", "Stage shares")}</ul></details>
        <details id="tools" data-group><summary><span data-count>1</span></summary><ul>${row("/tools/arm", "Arm torque", "Holding torque")}</ul></details>
        <section id="about" data-group><span data-count>2</span><ul>${row("/about", "About", "Who runs it")}${row("/japan", "Supply chain", "Gears")}</ul></section></div>`;
    new Function(SITE_INDEX_SCRIPT)();
    const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const input = $<HTMLInputElement>("input");
    return {
        input,
        type(value: string) {
            input.value = value;
            input.dispatchEvent(new Event("input"));
        },
        metals: $<HTMLDetailsElement>("#metals"),
        tools: $<HTMLDetailsElement>("#tools"),
        about: $("#about"),
        total: $(".si-total"),
        empty: $(".si-empty"),
        actions: $(".si-actions"),
        button: $<HTMLButtonElement>("button"),
        visible: () => [...document.querySelectorAll<HTMLElement>("[data-group]:not([hidden]) li:not([hidden]) .si-path")].map((e) => e.textContent),
    };
}

test("the script reveals the controls; Expand all toggles every folder", () => {
    const v = mount();
    expect([v.input.hidden, v.actions.hidden, v.metals.open]).toEqual([false, false, false]);
    v.button.click();
    expect([v.metals.open, v.tools.open, v.button.textContent]).toEqual([true, true, "Collapse all"]);
    v.button.click();
    expect([v.metals.open, v.tools.open, v.button.textContent]).toEqual([false, false, "Expand all"]);
});

test("filter matches path, title and description, any case, all words", () => {
    const v = mount();
    v.type("japan");
    expect(v.visible()).toEqual(["/metals/japan", "/japan"]);
    v.type("  JAPAN magnet ");
    expect(v.visible()).toEqual(["/metals/japan"]);
    v.type("neodymium");
    expect(v.visible()).toEqual(["/metals"]);
});

test("filter opens matching folders, hides empty groups and updates counts", () => {
    const v = mount();
    v.type("japan");
    expect([v.metals.open, v.metals.hidden, v.tools.hidden, v.about.hidden]).toEqual([true, false, true, false]);
    expect(v.total.textContent).toBe("2 pages");
    expect(v.metals.querySelector("[data-count]")!.textContent).toBe("1");
    v.type("neodymium");
    expect(v.total.textContent).toBe("1 page");
});

test("no match shows a short empty state; clearing restores the folders", () => {
    const v = mount();
    v.tools.open = true;
    v.type("<b>zzz");
    expect(v.empty.hidden).toBe(false);
    expect(v.empty.textContent).toBe('No pages match "<b>zzz".');
    expect([v.total.textContent, v.actions.hidden]).toEqual(["0 pages", true]);
    v.type("");
    expect([v.empty.hidden, v.actions.hidden, v.total.textContent]).toEqual([true, false, "5 pages"]);
    expect([v.metals.open, v.tools.open]).toEqual([false, true]);
    expect(v.visible()).toHaveLength(5);
});
