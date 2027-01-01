import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { PublicHeader } from "../src/components/PublicHeader";
import { CommandPalette } from "../src/components/CommandPalette";
import { MARKET_INTEL_GROUPS, SEARCH_LINK, publicHeader, supplyChainMenu } from "../../src/public-navigation";

afterEach(cleanup);

const MARKET = MARKET_INTEL_GROUPS.flatMap((g) => g.links.map(([href]) => href));
const SUPPLY = supplyChainMenu().flatMap((g) => g.links.map((l) => l.href));

test("Explore holds market intel and Supply chain is its own dropdown", () => {
    const view = render(<PublicHeader path="/patents" />);
    const menus = [...view.container.querySelectorAll(".site-sub")];
    expect(menus.map((m) => m.getAttribute("data-menu"))).toEqual(["supply-chain", "explore"]);
    const [supply, explore] = menus as [Element, Element];
    const market = [...explore.querySelectorAll(".site-sub-panel > section")];
    expect(market.map((s) => s.getAttribute("data-group"))).toEqual(["market-intel"]);
    expect(Boolean(market[0]!.querySelector('h3 > svg.site-nav-icon[aria-hidden="true"]'))).toBe(true);
    expect([...explore.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(MARKET);
    expect([...supply.querySelectorAll(".site-sub-panel h3")].map((h) => h.textContent)).toEqual(["Chain", "Countries"]);
    expect([...supply.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(SUPPLY);
    expect(explore.querySelector("summary")?.className).toBe("is-current");
    expect(supply.querySelector("summary")?.className).toBe("");
    expect(view.container.querySelector('a[aria-current="page"]')?.getAttribute("href")).toBe("/patents");
});

test("Supply chain links to /sc and its arrow opens the list", () => {
    const view = render(<PublicHeader path="/metals" />);
    const split = view.container.querySelector("nav > .site-split")!;
    const link = split.querySelector<HTMLAnchorElement>(":scope > a")!;
    expect(link.getAttribute("href")).toBe("/sc");
    expect(link.textContent).toBe("Supply chain");
    expect(link.className).toBe("is-current");
    const menu = split.querySelector<HTMLDetailsElement>("details")!;
    expect(menu.querySelector("summary")?.getAttribute("aria-label")).toBe("Supply chain pages");
    expect(menu.querySelector("summary a")).toBeNull();
    expect(view.container.querySelector("nav")!.lastElementChild?.previousElementSibling?.getAttribute("data-menu")).toBe("explore");
    const chain = [...menu.querySelectorAll("section:first-child a")];
    expect(chain.every((a) => a.querySelector('svg.site-nav-icon[aria-hidden="true"]'))).toBe(true);
    const countries = [...menu.querySelectorAll("section:last-child a")];
    expect(countries.map((a) => a.textContent)).toEqual(["🇯🇵Japan", "🇨🇳China", "🇰🇷Korea", "🇺🇸United States", "🇩🇪Germany", "🇨🇭Switzerland", "🇬🇧United Kingdom", "🇹🇼Taiwan", "🇨🇦Canada", "🇫🇷France", "🇮🇹Italy"]);
    expect(countries.every((a) => a.querySelector('span[aria-hidden="true"]'))).toBe(true);
    // Server and client headers agree.
    expect(publicHeader("/metals")).toContain('<a href="/japan"><span aria-hidden="true">🇯🇵</span>Japan</a>');
    expect(publicHeader("/metals")).toContain('<div class="site-split"><a href="/sc" class="is-current">');
});

// Eight: seven for the site itself, plus the X account icon at the end.
test("header keeps eight or fewer top-level items", () => {
    const view = render(<PublicHeader path="/" />);
    const header = view.container.querySelector("header")!;
    const top = header.querySelectorAll(":scope > a:not(.site-brand), nav > a, nav > .site-sub, nav > .site-split");
    expect(top.length).toBeLessThanOrEqual(8);
});

test("search is a labelled header icon that opens the palette, and Cmd+K still works", async () => {
    const view = render(<><PublicHeader path="/" /><CommandPalette /></>);
    const search = view.container.querySelector<HTMLAnchorElement>("header a.site-search")!;
    expect(search.getAttribute("aria-label")).toBe(SEARCH_LINK.label);
    expect(search.getAttribute("title")).toContain("⌘K");
    expect(search.textContent).toBe("");
    expect(document.querySelector(".cmdk-trigger")).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    await act(async () => { search.dispatchEvent(click); });
    expect(click.defaultPrevented).toBe(true);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await act(async () => { fireEvent.keyDown(window, { key: "k", metaKey: true }); });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await act(async () => { fireEvent.keyDown(window, { key: "k", ctrlKey: true }); });
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
});

test("the palette takes typing at once and lists matches when the catalog arrives", async () => {
    const view = render(<CommandPalette />);
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    const input = view.getByLabelText("Search query") as HTMLInputElement;
    // happy-dom lacks `oninput` on document; React's polyfill reads on keyup.
    const type = (value: string) => {
        fireEvent.focusIn(input);
        fireEvent.change(input, { target: { value } });
        fireEvent.keyUp(input);
    };
    type("ak80-9");
    // Never "No matches" before there is anything to match.
    expect(view.queryByText(/No matches/)).toBeNull();
    await waitFor(() => expect(view.container.querySelector(".cmdk-list")?.getAttribute("aria-busy")).toBe("false"));
    expect(input.value).toBe("ak80-9");
    expect(view.container.querySelector(".cmdk-item")?.textContent).toContain("AK80-9");
    type("zzzz");
    expect(view.getByText(/No matches/)).toBeTruthy();
});

test("without a mounted palette the search icon stays a plain link", () => {
    const view = render(<PublicHeader path="/" />);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    view.container.querySelector("a.site-search")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
});

test("server-rendered header carries the same menu and search icon", () => {
    const html = publicHeader("/");
    expect(html).toContain('data-menu="explore"');
    expect(html).not.toContain('data-menu="market-intel"');
    expect(html).toContain(`class="site-search" aria-label="${SEARCH_LINK.label}"`);
    for (const href of [...MARKET, ...SUPPLY]) expect(html).toContain(`href="${href}"`);
});

test("modified clicks on the search icon keep normal link behaviour", async () => {
    const view = render(<><PublicHeader path="/" /><CommandPalette /></>);
    const search = view.container.querySelector<HTMLAnchorElement>("header a.site-search")!;
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
        const click = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
        await act(async () => { search.dispatchEvent(click); });
        expect(click.defaultPrevented).toBe(false);
        expect(document.querySelector('[role="dialog"]')).toBeNull();
    }
});
