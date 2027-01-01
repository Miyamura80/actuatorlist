import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { buildersOutsideChina } from "../../src/supply-chain/metals/builders";
import { METAL_IDS } from "../../src/supply-chain/metals/elements";
import { humanoidMass, massRangeText, massText } from "../../src/supply-chain/metals/humanoid-mass";
import { METAL_PHOTOS } from "../../src/supply-chain/metals/photos";
import { PRICE_SERIES } from "../../src/supply-chain/metals/prices";
import type { MetalStage } from "../../src/supply-chain/metals/stage-shares";
import { Metals } from "../src/pages/supply-chain/metals/Metals";
import { readState, writeState } from "../src/pages/supply-chain/metals/url-state";

const setURL = (path: string) =>
    (window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`http://localhost${path}`);

const realMatchMedia = window.matchMedia;
afterEach(() => {
    cleanup();
    window.matchMedia = realMatchMedia;
});

const pressed = (root: ParentNode, group: string) =>
    [...root.querySelectorAll(`[aria-label="${group}"] button[aria-pressed="true"]`)].map((b) => b.textContent);

test("renders the six sections, six element tiles and the sources", () => {
    setURL("/metals");
    const view = render(<Metals />);
    const c = view.container;
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe("Magnet metals");
    expect([...c.querySelectorAll(".mt-sec > h2")].map((h) => h.textContent)).toEqual([
        "01What goes in",
        "02Where it comes from",
        "03How much is left",
        "04How the price moved",
        "05Who sets the price",
        "06What it is used for",
    ]);
    expect(c.querySelectorAll(".mt-tile")).toHaveLength(6);
    // Default view: every Nd stage, mining first with China on top.
    expect(c.querySelectorAll(".mt-stages > *")).toHaveLength(4);
    expect(c.querySelector(".mt-top")?.getAttribute("aria-label")).toBe("Top country: China 69%");
    expect(c.querySelector("details.sc-sources")).not.toBeNull();
    // Exactly one call to action.
    expect(c.querySelectorAll(".mt-cta")).toHaveLength(1);
});

const stagesShown = (root: ParentNode) =>
    [...root.querySelectorAll(".mt-stages [data-stage]")].map((e) => e.getAttribute("data-stage"));
const ALL_STAGES: MetalStage[] = ["mining", "separation", "metal-alloy", "magnet"];

test("element deep link shows the full chain, with gaps where no split exists", () => {
    setURL("/metals?element=dy");
    const view = render(<Metals />);
    const c = view.container;
    expect(c.querySelector('.mt-tile[data-element="dy"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(stagesShown(c)).toEqual(ALL_STAGES);
    expect(c.querySelector('.mt-stage[data-stage="separation"] .mt-top')?.getAttribute("aria-label")).toBe(
        "Top country: China 95%",
    );
    // Heavy rare earth mining has no country split: drawn as a gap.
    expect(c.querySelector('.mt-gap[data-stage="mining"]')?.textContent).toContain("Myanmar");
});

test("there is no stage picker, and picking an element keeps the full chain", () => {
    setURL("/metals");
    const view = render(<Metals />);
    const c = view.container;
    expect(c.querySelector('[aria-label="Stage"]')).toBeNull();
    expect(view.queryByRole("button", { name: "Whole chain" })).toBeNull();
    act(() => {
        fireEvent.click(c.querySelector('.mt-tile[data-element="co"]')!);
    });
    expect(window.location.search).toBe("?element=co");
    expect(stagesShown(c)).toEqual(ALL_STAGES);
    // Cobalt mining is Congo-led; China leads refining; reserves follow.
    expect(c.querySelector('.mt-stage[data-stage="mining"] .mt-top')?.getAttribute("aria-label")).toContain("Congo");
    const refining = c.querySelector('.mt-stage[data-stage="separation"]');
    expect(refining?.textContent).toContain("Refining");
    expect(refining?.querySelector(".mt-top")?.getAttribute("aria-label")).toContain("China");
    // Small refiners are drawn in Other, and the note says so.
    expect(refining?.querySelectorAll(".sc-waffle-legend li")).toHaveLength(8);
    expect(refining?.textContent).toContain("under 1% are drawn in Other");
    expect(c.querySelector('.mt-gap[data-stage="magnet"]')?.textContent).toContain("samarium cobalt magnets");
    expect(pressed(c, "Commodity")).toEqual(["Cobalt"]);
    expect(c.querySelector('.mt-res-list li[data-country="CD"]')).not.toBeNull();
    // The registry tracks no cobalt companies.
    expect(c.querySelector(".mt-outside, .mt-outside-more")).toBeNull();
});

test.each(["?stage=separation", "?chain=1", "?element=nd&stage=magnet&chain=1"])(
    "old link %s opens the full chain and loses the stale params on the next pick",
    (search) => {
        setURL(`/metals${search}&event=controls-2025-10&at=2025-10`);
        const view = render(<Metals />);
        const c = view.container;
        expect(stagesShown(c)).toEqual(ALL_STAGES);
        act(() => {
            fireEvent.click(c.querySelector('.mt-tile[data-element="dy"]')!);
        });
        expect(window.location.search).toBe("?event=controls-2025-10&at=2025-10&element=dy");
        expect(stagesShown(c)).toEqual(ALL_STAGES);
    },
);

test("each stage folds its own companies outside China, with one set of links", () => {
    setURL("/metals");
    const c = render(<Metals />).container;
    const lists = [...c.querySelectorAll<HTMLDetailsElement>("details.mt-outside")];
    const stageOf = (d: Element) => d.parentElement?.querySelector("[data-stage]")?.getAttribute("data-stage");
    expect(lists.map(stageOf)).toEqual(ALL_STAGES);
    for (const d of lists) {
        const names = buildersOutsideChina("nd", stageOf(d) as MetalStage).map((b) => b.name);
        expect(d.open).toBe(false);
        expect(d.querySelector("summary")?.textContent).toBe(`Outside China ${names.length}`);
        expect([...d.querySelectorAll("li")].map((li) => li.textContent)).toEqual(
            names.map((n) => expect.stringContaining(n)),
        );
    }
    expect(c.querySelectorAll('.mt-where a[href="/metals/startups"]')).toHaveLength(1);
    expect(c.querySelectorAll('.mt-where a[href="/metals/investors"]')).toHaveLength(1);
});

test("no grade picker: old ?grade= links open and drop the param on the next pick", () => {
    setURL("/metals?grade=eh");
    const c = render(<Metals />).container;
    expect(c.querySelector('[aria-label="Temperature grade"], .mt-comp, .mt-grade-use')).toBeNull();
    expect(c.querySelector("#what-goes-in")?.textContent).not.toMatch(/grade|NdFeB by weight|Used in/i);
    act(() => {
        fireEvent.click(c.querySelector('.mt-tile[data-element="tb"]')!);
    });
    expect(window.location.search).toBe("?element=tb");
});

test("each tile shows how much of the metal one humanoid holds, as rough grams and five weights", () => {
    setURL("/metals");
    const c = render(<Metals />).container;
    const mass = [...c.querySelectorAll(".mt-tile .mt-mass")];
    expect(mass.map((m) => [m.querySelectorAll(".is-lit").length, m.querySelector(".mt-grams")?.textContent]))
        .toEqual(METAL_IDS.map((id) => [humanoidMass(id).tier ?? 0, massText(id)]));
    for (const m of mass) expect(m.querySelectorAll(".mt-weight")).toHaveLength(5);
    expect(mass[0]?.getAttribute("aria-label")).toBe(
        `In one humanoid: ${massText("nd").replace("~", "about ")}, ${humanoidMass("nd").tier} out of 5`);
    expect(mass[4]?.getAttribute("aria-label")).toBe("In one humanoid: none typical");
    // The old text row and its tags are gone; the link and the cue stay.
    expect(c.querySelector(".mt-humanoid, #what-goes-in .sc-tag")).toBeNull();
    expect(c.querySelector('.mt-keys a[href="/humanoids"]')).not.toBeNull();
    expect(c.querySelector(".mt-keys")?.textContent).toContain("in one humanoid, estimate");
});

test("each tile shows a photo and a price tier, never a price", () => {
    setURL("/metals");
    const c = render(<Metals />).container;
    const tiles = [...c.querySelectorAll(".mt-tile")];
    const lit = (root: Element) => root.querySelectorAll(".mt-price .is-lit").length;
    expect(tiles.map((t) => [t.getAttribute("data-element"), lit(t)])).toEqual([
        ["nd", 3],
        ["pr", 3],
        ["dy", 4],
        ["tb", 5],
        ["sm", 1],
        ["co", 3],
    ]);
    for (const t of tiles) {
        // All five signs are drawn, so the scale shows.
        expect(t.querySelector(".mt-price")?.textContent).toBe("$$$$$");
        expect(t.textContent).not.toMatch(/\$\d|kg/);
        expect(t.querySelector("img.mt-photo")?.getAttribute("alt")).not.toBe("");
    }
    expect(tiles[3]?.querySelector(".mt-price")?.getAttribute("aria-label")).toBe("Price: 5 out of 5, very expensive");
});

test.each([
    ["price", 0, 5, "$150 to $500"],
    ["mass", 1, 6, massRangeText("nd")],
] as const)("%s key opens on hover, focus and press, and Escape closes it however it opened", (_, i, rows, text) => {
    setURL("/metals");
    const c = render(<Metals />).container;
    const box = c.querySelectorAll(".mt-key-box")[i]!;
    const button = box.querySelector("button")!;
    const tip = box.querySelector<HTMLElement>(".mt-key-tip")!;
    expect(button.getAttribute("aria-describedby")).toBe(tip.id);
    expect(tip.querySelectorAll(".mt-key-row")).toHaveLength(rows);
    expect(tip.textContent).toContain(text);
    const shown = () => !tip.hidden && button.getAttribute("aria-expanded") === "true";
    const hover = () => act(() => { fireEvent.pointerEnter(box, { pointerType: "mouse" }); });
    const leave = () => act(() => { fireEvent.pointerLeave(box, { pointerType: "mouse" }); });
    const focus = () => act(() => { fireEvent.focus(button); });
    const press = () => act(() => {
        fireEvent.pointerDown(button);
        fireEvent.focus(button);
        fireEvent.click(button);
    });
    expect(shown()).toBe(false);
    for (const open of [hover, press, focus]) {
        open();
        expect(shown()).toBe(true);
        act(() => { fireEvent.keyDown(document.body, { key: "Escape" }); });
        expect(shown()).toBe(false);
        act(() => { fireEvent.blur(button); });
    }
    // A pressed key outlives the pointer; hover alone does not.
    hover();
    leave();
    expect(shown()).toBe(false);
    hover();
    press();
    leave();
    expect(shown()).toBe(true);
    act(() => { fireEvent.pointerDown(document.body); });
    expect(shown()).toBe(false);
});

test("photo credit names author and licence of every photo and links each original", () => {
    setURL("/metals");
    const credits = render(<Metals />).container.querySelector(".mt-credits")!;
    const links = [...credits.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(credits.textContent).toContain("cropped");
    for (const p of Object.values(METAL_PHOTOS)) {
        expect(credits.textContent).toContain(p.author);
        expect(credits.textContent).toContain(p.licence);
        expect(links).toContain(p.sourceUrl);
    }
});

test("price chart toggles series and scale, with events and the CN/export gap", () => {
    setURL("/metals");
    const view = render(<Metals />);
    const c = view.container;
    const series = () => [...c.querySelectorAll(".mt-series")].map((g) => g.getAttribute("data-series"));
    // Every metal is on from the start.
    expect(series()).toEqual(PRICE_SERIES.map((s) => s.id));
    const prices = within(c.querySelector(".mt-prices") as HTMLElement);
    act(() => {
        fireEvent.click(prices.getByRole("button", { name: "Co" }));
    });
    expect(series()).not.toContain("co-metal");
    const chart = c.querySelector(".mt-chart")!;
    expect(chart.getAttribute("aria-label")).toContain("log scale");
    act(() => {
        fireEvent.click(prices.getByRole("button", { name: "Linear" }));
    });
    expect(chart.getAttribute("aria-label")).toContain("linear scale");
    expect(c.querySelectorAll(".mt-pin")).toHaveLength(c.querySelectorAll(".mt-events li").length);
    expect(c.querySelector('.mt-spread li[data-element="tb"] .mt-spread-pct')?.textContent).toBe("+43%");
    // Every drawn point names its value and source.
    expect(c.querySelector('.mt-series[data-series="dy-oxide"] circle title')?.textContent).toContain("USGS");
});

test("the price chart reads any month by pointer or keyboard, and zooms to five years", () => {
    setURL("/metals");
    const c = render(<Metals />).container;
    const prices = within(c.querySelector(".mt-prices") as HTMLElement);
    const plot = c.querySelector<HTMLElement>(".mt-plot")!;
    expect(c.querySelector(".mt-read")).toBeNull();
    expect(plot.getAttribute("aria-valuetext")).toStartWith("Dec 2026");
    // The plot runs from x = 48 to 44 px short of the 720 px fallback width.
    plot.getBoundingClientRect = () => ({ left: 0, top: 0, width: 720, height: 480 }) as DOMRect;
    const readTitle = () => c.querySelector(".mt-read b")?.textContent;
    act(() => { fireEvent.pointerMove(plot, { pointerType: "mouse", clientX: 49 }); });
    expect(readTitle()).toBe("Jan 2011");
    act(() => { fireEvent.pointerLeave(plot, { pointerType: "mouse" }); });
    expect(readTitle()).toBeUndefined();
    act(() => { fireEvent.pointerUp(plot, { pointerType: "touch", clientX: 675 }); });
    expect(readTitle()).toBe("Dec 2026");
    act(() => { fireEvent.pointerLeave(plot, { pointerType: "touch" }); });
    expect(readTitle()).toBe("Dec 2026");
    act(() => { fireEvent.focus(plot); });
    act(() => { fireEvent.keyDown(plot, { key: "Home" }); });
    expect(plot.getAttribute("aria-valuetext")).toStartWith("Jan 2011");
    act(() => { fireEvent.keyDown(plot, { key: "End" }); });
    expect(c.querySelector(".mt-read")?.textContent).toContain("Dec 2026");
    // With no December reading, the newest ones stand in, not the 2025 average.
    const tb = [...c.querySelectorAll('.mt-read [data-row^="tb-"]')].map((r) => r.textContent);
    expect(tb).toEqual([expect.stringMatching(/Sep 2026.*1,532/), expect.stringMatching(/China.*Sep 2026.*1,074/)]);
    act(() => { fireEvent.keyDown(plot, { key: "Escape" }); });
    expect(c.querySelector(".mt-read")).toBeNull();
    act(() => { fireEvent.click(prices.getByRole("button", { name: "5 years" })); });
    act(() => { fireEvent.keyDown(plot, { key: "Home" }); });
    expect(plot.getAttribute("aria-valuetext")).toStartWith("Jan 2022");
    // January 2022 cobalt is that month's own average, not the year's.
    expect(c.querySelector('.mt-read [data-row="co-metal"]')?.textContent).toContain("$70.2");
});

test("reduced motion holds the page still", () => {
    window.matchMedia = ((query: string) => ({
        matches: query.includes("reduce"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    setURL("/metals");
    const view = render(<Metals />);
    expect(view.container.querySelector(".mt-page.is-still")).not.toBeNull();
});

test("URL state drops defaults and rejects unknown values", () => {
    expect(readState("?element=XX&stage=nope&grade=uh")).toEqual({ element: "nd" });
    expect(writeState("?ref=x&stage=magnet&chain=1&grade=eh", { element: "dy" })).toBe("?ref=x&element=dy");
});

test("the end-use section links to the market page and says when a metal has no split", () => {
    setURL("/metals?element=pr");
    const uses = render(<Metals />).container.querySelector(".mt-uses");
    expect(uses?.querySelector('a[href="/metals/market"]')).not.toBeNull();
    expect(uses?.textContent).toContain("Pr is sold with Nd");
});
