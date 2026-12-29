import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { getMetalRegion } from "../../src/supply-chain/metals/regions";
import { MetalRegionPage } from "../src/pages/supply-chain/metals/Region";
import { readRegionState, statusMatches, writeRegionState } from "../src/pages/supply-chain/metals/region-state";

const setURL = (path: string) =>
    (window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`http://localhost${path}`);

afterEach(cleanup);

const region = (slug: string) => {
    const r = getMetalRegion(slug);
    if (!r) throw new Error(`no region ${slug}`);
    return r;
};

test("the view round-trips through the URL, defaults left out", () => {
    const s = readRegionState("?stage=magnet&metal=dy&status=building&site=vulcan-benson&x=1");
    expect(s).toEqual({ stage: "magnet", metal: "dy", status: "building", site: "vulcan-benson" });
    expect(writeRegionState("?x=1", s)).toBe("?x=1&stage=magnet&metal=dy&status=building&site=vulcan-benson");
    expect(writeRegionState("", readRegionState("?stage=bogus"))).toBe("");
});

test("a site with no status counts as running", () => {
    expect(statusMatches("operating", undefined)).toBe(true);
    expect(statusMatches("building", "construction")).toBe(true);
    expect(statusMatches("planned", "operating")).toBe(false);
});

test("all stages shows four stage cards; a card narrows every section", () => {
    setURL("/metals/us");
    const view = render(<MetalRegionPage region={region("us")} />);
    const c = view.container;
    const cards = c.querySelectorAll(".mt-rg-card");
    expect(cards).toHaveLength(4);
    const allSites = c.querySelectorAll(".mt-rg-site").length;
    fireEvent.click(cards[3] as Element);
    expect(window.location.search).toBe("?stage=magnet");
    expect(c.querySelector(".mt-rg-focus")).not.toBeNull();
    // The company waffle for US magnets names Noveon first.
    expect(c.querySelector(".mt-rg-focus")?.textContent).toContain("Noveon Magnetics");
    const grid = c.querySelector(".mt-rg-grid") as HTMLElement;
    expect(within(grid).queryByText("Ramaco Resources")).toBeNull();
    expect(c.querySelectorAll(".mt-rg-site").length).toBeLessThanOrEqual(allSites);
});

test("the status filter narrows the site list", () => {
    setURL("/metals/us?stage=magnet&status=planned");
    const view = render(<MetalRegionPage region={region("us")} />);
    const names = [...view.container.querySelectorAll(".mt-rg-site-name")].map((n) => n.textContent);
    expect(names).toContain("Benson magnet factory");
    expect(names).not.toContain("Independence magnet plant");
});

test("cobalt names its refining stage and never borrows rare earth companies", () => {
    setURL("/metals/europe?metal=co");
    const view = render(<MetalRegionPage region={region("europe")} />);
    const c = view.container;
    const refining = c.querySelectorAll(".mt-rg-card")[1] as HTMLElement;
    expect(refining.textContent).toContain("Refining");
    expect(refining.textContent).toContain("8%");
    expect(refining.textContent).toContain("no cobalt companies tracked");
    fireEvent.click(refining);
    const focus = c.querySelector(".mt-rg-focus");
    expect(focus?.textContent).toContain("not cobalt");
    expect(focus?.textContent).not.toContain("Solvay");
    expect(c.querySelector("#stages-h")?.textContent).toContain("Refining");
    expect(view.getByRole("button", { name: "Refining" }).getAttribute("aria-pressed")).toBe("true");
});

test("cobalt cards: none listed outlines nothing, a small share keeps a decimal", () => {
    setURL("/metals/us?metal=co");
    const us = render(<MetalRegionPage region={region("us")} />).container.querySelectorAll(".mt-rg-card");
    expect(us[1]?.textContent).toContain("none listed");
    expect(us[1]?.querySelector(".is-maybe, .is-region")).toBeNull();
    expect(us[0]?.textContent).toContain("~0.1%");
    cleanup();
    setURL("/metals/seasia?metal=co");
    const sea = render(<MetalRegionPage region={region("seasia")} />).container.querySelectorAll(".mt-rg-card");
    expect(sea[1]?.textContent).toContain("~0.2%");
    expect(sea[1]?.querySelector(".is-maybe")).toBeNull();
    // Mining: Indonesia plus the Philippines, which the split folds into Other.
    expect(sea[0]?.querySelectorAll(".is-region")).toHaveLength(15);
});

test("India's cobalt refining reads as unknown, not as none", () => {
    setURL("/metals/india?metal=co");
    const c = render(<MetalRegionPage region={region("india")} />).container;
    const card = c.querySelectorAll(".mt-rg-card")[1] as HTMLElement;
    expect(card.textContent).toContain("unknown");
    expect(card.textContent).toContain("could not estimate");
    expect(card.textContent).not.toContain("none listed");
    fireEvent.click(card);
    expect(c.querySelector(".mt-rg-top")?.textContent).toContain("unknown");
});

test("a stage no source splits cites what it says", () => {
    setURL("/metals/us?metal=co&stage=magnet");
    const c = render(<MetalRegionPage region={region("us")} />).container;
    expect(c.querySelector(".mt-rg-focus .mt-gap .sc-ref")).not.toBeNull();
    expect(c.querySelector("#sources")?.textContent ?? c.textContent).toContain("Rare earth elements: pathways");
});
