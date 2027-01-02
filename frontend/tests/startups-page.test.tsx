import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { STARTUPS } from "../../src/startups";
import { METAL_STARTUPS } from "../../src/supply-chain/metals/startups";
import { MetalStartups } from "../src/pages/supply-chain/metals/Startups";
import { Startups } from "../src/pages/Startups";

afterEach(cleanup);

test("output shows as a badge where reported, and a mostly undisclosed output map is dropped", () => {
    const c = render(<Startups />).container;
    const reported = STARTUPS.filter((s) => s.unitsPerMonth !== null).length;
    expect(c.querySelectorAll(".su-row")).toHaveLength(STARTUPS.length);
    expect(c.querySelectorAll(".su-badge")).toHaveLength(reported);
    expect([...c.querySelectorAll(".su-head span")].map((s) => s.textContent)).not.toContain("Output");
    expect(c.querySelectorAll(".su-map")).toHaveLength(reported * 2 >= STARTUPS.length ? 2 : 1);
    expect(c.querySelector(".su-map figcaption")?.textContent).toMatch(/raised/i);
});

test("a direct link opens its row, and the address follows the row last opened", () => {
    const scrolled: string[] = [];
    const scrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function () { scrolled.push(`${this.id}${this.hasAttribute("open") ? " open" : ""}`); };
    const toggle = (row: HTMLDetailsElement, open: boolean) => {
        row.open = open;
        act(() => void row.dispatchEvent(new Event("toggle")));
    };
    try {
        for (const [Page, path] of [[Startups, "/startups"], [MetalStartups, "/metals/startups"]] as const) {
            const at = (hash: string) => window.history.replaceState(null, "", `${path}?x=1${hash}`);
            scrolled.length = 0;
            at("");
            const ids = [...render(<Page />).container.querySelectorAll(".su-row")].map((r) => r.id);
            expect(ids.every((id) => /^[a-z0-9-]+$/.test(id))).toBe(true);
            expect(new Set(ids).size).toBe(ids.length);
            cleanup();

            const [first, second] = [ids[0]!, ids.at(-1)!];
            at(`#${second}`);
            const c = render(<Page />).container;
            const row = (id: string) => c.querySelector<HTMLDetailsElement>(`[id="${id}"]`)!;
            expect([...c.querySelectorAll(".su-row[open]")].map((r) => r.id)).toEqual([second]);
            expect(scrolled).toContain(`${second} open`);

            toggle(row(first), true);
            expect(window.location.pathname + window.location.search + window.location.hash).toBe(`${path}?x=1#${first}`);
            toggle(row(second), false); // not the row in the address, so it stays
            expect(window.location.hash).toBe(`#${first}`);
            toggle(row(first), false);
            expect(window.location.hash).toBe("");

            // fold-script.test.ts leaves the site's inline script listening, which
            // also scrolls to the address, so do not count the calls.
            scrolled.length = 0;
            at(`#${second}`);
            act(() => void window.dispatchEvent(new Event("hashchange")));
            expect(row(second).open).toBe(true);
            expect(scrolled).toContain(`${second} open`);
            cleanup();
        }
    } finally {
        Element.prototype.scrollIntoView = scrollIntoView;
        window.history.replaceState(null, "", "/");
    }
});

test("both pages open grouped by segment, with an X link in every row that has an account", () => {
    for (const [Page, startups] of [[Startups, STARTUPS], [MetalStartups, METAL_STARTUPS]] as const) {
        const c = render(<Page />).container;
        expect([...c.querySelectorAll(".su-pill")].map((p) => p.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
        expect(c.querySelectorAll(".su-legend li")).toHaveLength(new Set(startups.map((s) => s.segment)).size);

        const shown = Object.fromEntries(
            [...c.querySelectorAll(".su-row")].flatMap((r) => {
                const a = r.querySelector("summary .su-x a");
                return a ? [[r.id, [a.getAttribute("href"), a.getAttribute("aria-label"), a.getAttribute("target")]]] : [];
            }),
        );
        expect(shown).toEqual(
            Object.fromEntries(startups.flatMap((s) => (s.x ? [[s.id, [`https://x.com/${s.x}`, `${s.name} on X`, "_blank"]]] : []))),
        );
        cleanup();
    }
});

test("a treemap tile opens its company in a side panel, by click or key", () => {
    for (const [Page, startups] of [[Startups, STARTUPS], [MetalStartups, METAL_STARTUPS]] as const) {
        const c = render(<Page />).container;
        const tiles = [...c.querySelectorAll<SVGGElement>(".su-tile")];
        expect(tiles).toHaveLength(startups.length);
        const panel = () => c.querySelector('[role="dialog"]');
        for (const s of startups) {
            const tile = tiles.find((t) => t.getAttribute("aria-label")?.startsWith(`${s.name}: `))!;
            fireEvent.click(tile);
            expect(panel()?.querySelector("h2")?.textContent).toBe(s.name);
            const row = c.querySelector(`[id="${s.id}"] .su-detail`);
            expect(panel()?.querySelector(".su-detail")?.innerHTML).toBe(row!.innerHTML);
            fireEvent.keyDown(document, { key: "Escape" });
            expect(panel()).toBeNull();
        }
        const tile = tiles[0]!;
        for (const key of ["Enter", " "]) {
            act(() => tile.focus());
            fireEvent.keyDown(tile, { key });
            expect(panel()).not.toBeNull();
            fireEvent.click(panel()!.querySelector(".drawer-close")!);
            expect(panel()).toBeNull();
            expect(document.activeElement).toBe(tile);
        }
        cleanup();
    }
});
