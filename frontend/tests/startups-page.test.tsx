import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { STARTUPS } from "../../src/startups";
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
    const at = (hash: string) => window.history.replaceState(null, "", `/startups?x=1${hash}`);
    const toggle = (row: HTMLDetailsElement, open: boolean) => {
        row.open = open;
        act(() => void row.dispatchEvent(new Event("toggle")));
    };
    try {
        for (const Page of [Startups, MetalStartups]) {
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

            toggle(row(first), true);
            expect(window.location.search + window.location.hash).toBe(`?x=1#${first}`);
            toggle(row(second), false); // not the row in the address, so it stays
            expect(window.location.hash).toBe(`#${first}`);
            toggle(row(first), false);
            expect(window.location.hash).toBe("");

            at(`#${second}`);
            act(() => void window.dispatchEvent(new Event("hashchange")));
            expect(row(second).open).toBe(true);
            cleanup();
        }
    } finally {
        window.history.replaceState(null, "", "/");
    }
});
