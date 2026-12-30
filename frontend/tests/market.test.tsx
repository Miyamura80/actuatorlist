import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { mountApp } from "../src/startup";
import { Market } from "../src/pages/market/Market";
import { bottomUp, DEFAULT_HUMANOIDS, dollarTotal, DRIVER_CHARTS, FLOW_VIEWS, formatCount, HUMANOID_GROWTH, HUMANOID_POINTS, HUMANOID_SHIPMENT_CHART, HUMANOID_STOPS, jointTotal, MARKET_SCOPES, MARKET_SPLITS, roughUsd, SOURCES } from "../../src/market";

afterEach(cleanup);

test("the app routes /market to the market page", async () => {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL("http://localhost:1/market");
    document.body.innerHTML = '<div id="root"></div>';
    const root = document.getElementById("root")!;
    let mounted: ReturnType<typeof mountApp> | undefined;
    try {
        await act(async () => {
            mounted = mountApp(root);
        });
        expect(root.querySelector("h1")?.textContent).toBe("The actuator market for AI robotics");
    } finally {
        await act(async () => {
            mounted?.unmount();
        });
        document.body.innerHTML = "";
    }
});

test("every size is cited, and only the robot-only one is marked", () => {
    const { container } = render(<Market />);
    const rows = container.querySelectorAll(".ma-scopes li");
    expect(rows).toHaveLength(MARKET_SCOPES.length);
    for (const r of rows) expect(r.querySelector(".ma-refs a")).toBeTruthy();
    expect(container.querySelectorAll(".ma-scopes .is-robots")).toHaveLength(1);
});

// A section by its heading, or the fold whose row holds it.
const part = (view: ReturnType<typeof render>, id: string) => view.container.querySelector(`#${id}`)?.closest("section, details") as HTMLElement;

test("the driver sum is one closed fold below the maps, with its result on the row", () => {
    const view = render(<Market />);
    const fold = part(view, "ma-drivers") as HTMLDetailsElement;
    expect(fold.tagName).toBe("DETAILS");
    expect(fold.open).toBe(false);
    expect(fold.querySelector("summary")?.textContent).toContain(`If ${formatCount(DEFAULT_HUMANOIDS)} humanoids ship: ~${roughUsd(bottomUp(DEFAULT_HUMANOIDS).usd)} of actuators`);
    // Folds inside it hold no further folds.
    expect([...fold.querySelectorAll("details")].filter((d) => d.querySelector("details"))).toHaveLength(0);
    const maps = part(view, "ma-compare");
    expect(maps.compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(maps.querySelector(".ma-switch")).toBeTruthy();
    expect(maps.closest("details")).toBeNull();
});

test("every other published forecast chart is in the fold, and every humanoid count too", () => {
    const view = render(<Market />);
    for (const c of DRIVER_CHARTS) expect(part(view, "ma-drivers").querySelector(`figure[aria-label="${c.title}"]`)).toBeTruthy();
    const text = part(view, "ma-drivers").textContent ?? "";
    for (const p of HUMANOID_POINTS) expect(text).toContain(p.humanoids.toLocaleString("en-US"));
});

test("the slider drives the sum, the spoken value and the drive chart", () => {
    const view = render(<Market />);
    const section = part(view, "ma-drivers");
    const slider = view.getByRole("slider", { name: /humanoids ship in a year/ }) as HTMLInputElement;
    const check = (n: number) => {
        const b = bottomUp(n);
        const result = section.querySelector(".ma-result")?.textContent ?? "";
        expect(result).toContain(`If ${formatCount(n)} humanoids ship in a year, they need about ${formatCount(b.actuators)} actuators`);
        expect(result).toContain(roughUsd(b.usd));
        expect(slider.getAttribute("aria-valuetext")).toContain(`${n.toLocaleString("en-US")} humanoids`);
        expect(section.querySelector(`.fk-node-hit[aria-label="Humanoids: ${roughUsd(b.usd)}"]`)).toBeTruthy();
    };
    check(DEFAULT_HUMANOIDS);
    // happy-dom never fires React's change for a range input, so call its handler.
    const props = Object.entries(slider).find(([k]) => k.startsWith("__reactProps"))?.[1] as { onChange: (e: unknown) => void };
    act(() => props.onChange({ currentTarget: { value: String(HUMANOID_STOPS.indexOf(1_000_000)) } }));
    check(1_000_000);
    fireEvent.click(view.getByRole("button", { name: /^13\.3k/ }));
    check(13_318);
});

test("one switch moves the drive chart and the maps from dollars to joints", () => {
    const view = render(<Market />);
    const drivers = part(view, "ma-drivers");
    const totals = () => [...part(view, "ma-compare").querySelectorAll(".ma-compare p b")].map((b) => b.textContent);
    for (const b of view.getAllByRole("button", { name: "Dollars" })) expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(totals()).toEqual(FLOW_VIEWS.map((v) => roughUsd(dollarTotal(v)!)));
    expect(drivers.querySelector(".ma-drives")?.textContent).toContain("Not priced, so left out of these dollars: mobile robots (234k joints) and quadrupeds (552k joints)");
    expect(drivers.querySelector(".fk-node-hit[aria-label^='Quadrupeds']")).toBeNull();
    fireEvent.click(within(part(view, "ma-compare")).getByRole("button", { name: "Joints" }));
    expect(totals()).toEqual(FLOW_VIEWS.map((v) => formatCount(jointTotal(v))));
    expect(drivers.querySelector(".fk-node-hit[aria-label^='Quadrupeds']")).toBeTruthy();
});

test("a focused band shows dollars and joints", () => {
    const view = render(<Market />);
    const drives = view.container.querySelector(".ma-drives") as HTMLElement;
    fireEvent.focus(drives.querySelector('.fk-link-key[aria-label^="Humanoids to"]') as HTMLElement);
    expect(drives.querySelector(".fk-readout")?.textContent).toMatch(/^Humanoids to .+\$.+ joints$/);
});

test("2025 and every 2030 forecast show at once, on one scale", () => {
    const view = render(<Market />);
    const maps = [...part(view, "ma-compare").querySelectorAll(".ma-compare li")] as HTMLElement[];
    expect(maps).toHaveLength(FLOW_VIEWS.length);
    const area = maps.map((m) => {
        const [, , w, h] = (m.querySelector("svg")?.getAttribute("viewBox") ?? "").split(" ").map(Number);
        return w! * h!;
    });
    for (const [i, v] of FLOW_VIEWS.entries()) {
        expect(area[i]! / area[0]!).toBeCloseTo(dollarTotal(v)! / dollarTotal(FLOW_VIEWS[0]!)!, 5);
    }
});

test("AI robots come first, side by side and unsummed, with factory robots for scale", () => {
    const view = render(<Market />);
    const table = part(view, "ma-ai").querySelector(".ma-ai") as HTMLElement;
    const names = (group: string) => [...table.querySelectorAll(`.is-${group} th[scope="row"]`)].map((t) => t.textContent);
    expect(names("ai")).toEqual(["Humanoids", "Quadrupeds", "Robot arms (cobots)"]);
    expect(names("context")).toEqual(["Other factory robots", "Transport robots"]);
    expect(table.textContent).toContain("not priced46k robots, 552k joints");
    expect(table.textContent).not.toContain("Total");
    expect(view.container.querySelector(".tool-lede")?.textContent).toContain("Humanoids, quadrupeds and robot arms");
    expect(part(view, "ma-ai").querySelector(".info-tip-text")?.textContent).toContain("no published count of AI-driven robot arms");
    // Bars are the projected kind in 2030 only.
    for (const row of table.querySelectorAll('tr:has(th[scope="row"])')) {
        const [now, later] = [...row.querySelectorAll("td")];
        expect(now!.querySelector(".is-projected")).toBeNull();
        if (later!.querySelector(".pj-fill")) expect(later!.querySelector(".is-projected")).toBeTruthy();
    }
    fireEvent.click(view.getAllByRole("button", { name: "Joints" })[0] as HTMLElement);
    expect(table.querySelectorAll(".is-ai tr")[2]?.querySelector(".pj-fill")).toBeTruthy();
});

test("humanoid shipments and their growth are open on the page, counted apart from projected", () => {
    const view = render(<Market />);
    const section = part(view, "ma-shipments");
    expect(section.closest("details")).toBeNull();
    expect(section.querySelector(`figure[aria-label="${HUMANOID_SHIPMENT_CHART.title}"]`)).toBeTruthy();
    expect(section.querySelector(".ma-lead")?.textContent).toContain("3.7x in a year: 5.1k shipped in the first half of 2025, 19.1k in the first half of 2026.");
    const steps = [...section.querySelectorAll(".ma-growth li")];
    expect(steps).toHaveLength(HUMANOID_GROWTH.length);
    for (const [i, g] of HUMANOID_GROWTH.entries()) {
        expect(steps[i]!.querySelector(".pj-fill")?.classList.contains("is-projected")).toBe(g.projected);
        expect(steps[i]!.textContent).toContain(g.publisher);
        expect(steps[i]!.querySelector(".ma-refs a")).toBeTruthy();
    }
    expect(section.querySelector(".ma-lead")?.textContent).toContain("Quadrupeds grew 1.8x, from 14.8k to 26k.");
    expect(section.querySelector(".ma-growth")?.textContent).toContain("2.3k to 13.3k, Omdia");
});

test("a tile's area is the same per dollar, and per joint, on every map", () => {
    const view = render(<Market />);
    const check = (value: (v: (typeof FLOW_VIEWS)[number], r: (typeof FLOW_VIEWS)[number]["inputs"][number]["robot"]) => number | null) => {
        const maps = [...part(view, "ma-compare").querySelectorAll(".ma-compare li")] as HTMLElement[];
        const rates = FLOW_VIEWS.flatMap((v, i) => {
            const drawn = v.inputs.flatMap(({ robot }) => value(v, robot) ?? []).sort((a, b) => b - a);
            // Each tile is drawn 1 unit short of its cell on every side.
            const cells = [...maps[i]!.querySelectorAll(".su-tile > rect")].map((r) => (Number(r.getAttribute("width")) + 2) * (Number(r.getAttribute("height")) + 2)).sort((a, b) => b - a);
            expect(cells).toHaveLength(drawn.length);
            return cells.map((c, n) => c / drawn[n]!);
        });
        for (const r of rates) expect(r / rates[0]!).toBeCloseTo(1, 5);
    };
    check(dollarTotal);
    fireEvent.click(within(part(view, "ma-compare")).getByRole("button", { name: "Joints" }));
    check(jointTotal);
});

test("the factory robot treemaps draw every tile and tag ours", () => {
    const view = render(<Market />);
    const splits = view.container.querySelectorAll(".ma-split");
    expect(splits).toHaveLength(MARKET_SPLITS.length);
    for (const [i, s] of MARKET_SPLITS.entries()) expect(splits[i]!.querySelectorAll(".su-tile")).toHaveLength(s.tiles.length);
    expect(splits[0]!.querySelector(".ma-note")?.textContent).toContain("our estimate Rest of Asia, Rest of Americas, Elsewhere.");
});

test("every 2030 map is drawn, grouped and named as projected, and 2025 is not", () => {
    const view = render(<Market />);
    const groups = [...part(view, "ma-compare").querySelectorAll(".ma-group")];
    expect(groups.map((g) => g.querySelector("h3")?.textContent)).toEqual(["2025", "2030 Projected"]);
    expect(groups.map((g) => g.querySelectorAll("li").length)).toEqual([1, FLOW_VIEWS.length - 1]);
    for (const [i, projected] of [false, true].entries()) {
        for (const tile of groups[i]!.querySelectorAll(".su-tile")) {
            expect(tile.classList.contains("is-projected")).toBe(projected);
            expect(tile.querySelector("title")?.textContent?.endsWith(", projected")).toBe(projected);
        }
        for (const svg of groups[i]!.querySelectorAll("svg")) expect(svg.getAttribute("aria-label")?.endsWith(", projected")).toBe(projected);
    }
});

test("the driver sum reads as a what-if, except at the count that shipped", () => {
    const view = render(<Market />);
    const section = part(view, "ma-drivers");
    const bars = () => [...section.querySelectorAll(".ma-chain-bar i")].map((i) => i.classList.contains("is-projected"));
    expect(bars()).toEqual([true, false]);
    for (const b of section.querySelectorAll(".ma-presets button")) expect(b.textContent?.includes("projected")).toBe(!b.textContent?.includes("2025"));
    fireEvent.click(view.getByRole("button", { name: /^13\.3k/ }));
    expect(bars()).toEqual([false, false]);
    expect(section.querySelector(".ma-drives")?.classList.contains("pj-zone")).toBe(false);
});

test("a footnote opens the folded source list", () => {
    const { container } = render(<Market />);
    const list = container.querySelector("#ma-sources") as HTMLDetailsElement;
    expect(list.open).toBe(false);
    expect(list.querySelectorAll("li")).toHaveLength(Object.keys(SOURCES).length);
    fireEvent.click(container.querySelector(".ma-refs a") as HTMLElement);
    expect(list.open).toBe(true);
});

test("figures we worked out are tagged without opening anything", () => {
    const view = render(<Market />);
    for (const id of ["ma-drivers", "ma-ai", "ma-compare"]) expect(part(view, id).querySelectorAll(".ma-head .mk-own")).toHaveLength(1);
    // The closed row says "~", so it reads as rough before the tag shows.
    expect(part(view, "ma-drivers").querySelector("summary")?.textContent).toContain("~");
});
