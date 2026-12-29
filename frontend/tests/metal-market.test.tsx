import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ValueSankey } from "../src/components/flows/ValueSankey";
import { MAGNET_APPLICATIONS } from "../../src/supply-chain/metals/demand";
import { MAGNET_TOTALS } from "../../src/supply-chain/metals/demand-value";
import { MetalMarket } from "../src/pages/supply-chain/metals/MetalMarket";

afterEach(cleanup);

const press = (root: HTMLElement, text: string) => {
    const b = [...root.querySelectorAll<HTMLButtonElement>(".mt-seg button")].find((x) => x.textContent === text);
    if (!b) throw new Error(`no "${text}" button`);
    fireEvent.click(b);
};

test("renders four sections, the Sankeys, a treemap, the charts and one call to action", () => {
    const { container: c } = render(<MetalMarket />);
    expect(c.querySelector("h1")?.textContent).toBe("Magnet metal market");
    expect(c.querySelectorAll(".mt-sec")).toHaveLength(4);
    expect(c.querySelectorAll(".pch-chart")).toHaveLength(2);
    expect(c.querySelectorAll(".fk-sankey")).toHaveLength(4);
    expect(c.querySelectorAll(".mm-maps .su-map")).toHaveLength(3);
    expect(c.querySelectorAll("main details[open], main details details")).toHaveLength(0);
    expect(c.querySelectorAll(".cta-primary")).toHaveLength(1);
});

test("dollars lead everywhere, and one switch turns the page to tonnes", () => {
    const { container: c } = render(<MetalMarket />);
    for (const big of c.querySelectorAll(".mm-big")) expect(big.textContent).toContain("$");
    const groups = [...c.querySelectorAll(".mt-seg")].map((g) => [...g.querySelectorAll("button")].map((b) => b.textContent));
    expect(groups).toEqual([["Dollars", "Tonnes"], ["Rare earths", "Cobalt"], ["By metal", "Neodymium by use"]]);
    const titles = () => [...c.querySelectorAll(".pch-head h3")].map((h) => h.textContent);
    expect(titles()).toEqual(["Value of magnet rare earth oxides consumed", "Rare earth magnet sales"]);
    press(c, "Tonnes");
    expect(titles()[0]).toBe("Demand for the magnet rare earths");
    const nodes = labels(c, ".fk-node-hit");
    expect(nodes.find((n) => n.startsWith("Nd + Pr:"))).toMatch(/ kt · \d+%$/);
    expect(nodes).toContain("Samarium: not published");
    expect(nodes).toContain("EV motors: 7.3 kt");
    expect(c.querySelector(".mm-robot-value > b")?.textContent).toMatch(/ k?t$/);
});

test("sources behind closed tabs are numbered and listed from the start", () => {
    const { container: c } = render(<MetalMarket />);
    const listed = () => c.querySelectorAll(".sc-sources li").length;
    const before = listed();
    expect(before).toBeGreaterThan(10);
    expect(c.querySelector(".sc-sources")?.textContent).toContain("Adamas Intelligence");
    press(c, "Tonnes");
    expect(listed()).toBe(before);
});

const labels = (root: Element, selector: string) => [...root.querySelectorAll(selector)].map((n) => n.getAttribute("aria-label") ?? "");

test("metal uses lead with dollars, and samarium says it is not priced", () => {
    const { container: c } = render(<MetalMarket />);
    const nodes = labels(c, ".fk-node-hit");
    expect(nodes).toContain("Nd + Pr: $5.53B · 43%");
    expect(nodes).toContain("NdFeB magnets: $5.9B · 46%");
    expect(nodes).toContain("EV batteries: $2.37B · 18%");
    expect(nodes).toContain("Samarium: not priced");
    expect(nodes).toContain("SmCo magnets: not priced");
    expect(c.querySelectorAll(".fk-node.is-unpriced")).toHaveLength(2);
});

test("every flow gives its own amount to the keyboard and the readout", () => {
    const { container: c } = render(<MetalMarket />);
    const flows = labels(c, ".fk-link-key");
    expect(flows).toContain("Nd + Pr to NdFeB magnets: $4.42B · 80% of it");
    expect(flows).toContain("Samarium to SmCo magnets: not priced · 97% of it");
    const key = [...c.querySelectorAll(".fk-link-key")].find((b) => b.getAttribute("aria-label")?.startsWith("Dysprosium to"));
    fireEvent.focus(key as Element);
    expect(c.querySelector(".fk-readout")?.textContent).toBe("Dysprosium to NdFeB magnets$800M · 100% of it");
});

test("the magnet years stand side by side in dollars", () => {
    const { container: c } = render(<MetalMarket />);
    const years = [...c.querySelectorAll(".mm-years .fk-sankey")];
    expect(years.map((y) => y.querySelector(".fk-readout")?.textContent)).toEqual(["2020$3.99B", "2030$13B", "2050$25.2B"]);
    expect(years.map((y) => labels(y, ".fk-node-hit").find((l) => l.startsWith("EV motors")))).toEqual(["EV motors: $240M", "EV motors: $3.82B", "EV motors: $8.9B"]);
});

test("magnet treemaps share one scale: area per dollar is the same in every year", () => {
    const { container: c } = render(<MetalMarket />);
    const maps = [...c.querySelectorAll<HTMLElement>(".mm-maps li")];
    const perUnit = maps.flatMap((li, i) => {
        const { year } = MAGNET_TOTALS[i] as (typeof MAGNET_TOTALS)[number];
        // Tiles are inset by 2 units. Page width per drawing unit, the same factor for each map.
        const zoom = Number(li.style.getPropertyValue("--side")) / Number(li.querySelector("svg")?.getAttribute("viewBox")?.split(" ")[2]);
        const tiles = [...li.querySelectorAll(".su-tile")];
        expect(tiles).toHaveLength(MAGNET_APPLICATIONS.length);
        return MAGNET_APPLICATIONS.map((a) => {
            const rect = tiles.find((t) => t.querySelector("title")?.textContent?.startsWith(`${a.label},`))?.querySelector("rect");
            return ((Number(rect?.getAttribute("width")) + 2) * (Number(rect?.getAttribute("height")) + 2) * zoom ** 2) / a.tonnes[year].value;
        });
    });
    for (const x of perUnit) expect(x / (perUnit[0] ?? 0)).toBeCloseTo(1, 6);
});

test("the treemaps say why they sit below the sales forecast, in dollars only", () => {
    const { container: c } = render(<MetalMarket />);
    expect(c.querySelector("#share .mm-cue")?.textContent).toBe("At raw block prices, so lower than the sales forecast above.");
    press(c, "Tonnes");
    expect(c.querySelector(".mm-cue")).toBeNull();
});

test("robot bars keep one basis: oxide and element tonnes are never drawn against each other", () => {
    const { container: c } = render(<MetalMarket />);
    const widths = () => [...c.querySelectorAll<HTMLElement>(".mm-robots em")].map((e) => e.style.width);
    const dollars = widths();
    press(c, "Tonnes");
    expect(widths()).toEqual(dollars);
});

test("each robot label is the same part of Everything as its bar, in dollars and in tonnes", () => {
    const { container: c } = render(<MetalMarket />);
    const UNIT: Record<string, number> = { M: 1e6, B: 1e9, " kt": 1e3 };
    const read = (text: string | null | undefined) => {
        const m = /([\d.]+)(M|B| kt)/.exec(text ?? "");
        return Number(m?.[1]) * (UNIT[m?.[2] ?? ""] ?? Number.NaN);
    };
    const rows = () => [...c.querySelectorAll(".mm-robots li")].map((li) => ({
        width: Number.parseFloat(li.querySelector("em")?.style.width ?? "") / 100,
        amounts: [li.querySelector(".mm-robot-value b"), li.querySelector(".mm-robot-value .sc-num")].map((x) => read(x?.textContent)),
    }));
    const check = () => {
        const all = rows();
        const whole = all.at(-1);
        expect(all).toHaveLength(4);
        expect(whole?.width).toBe(1);
        // Labels are rounded, so allow 1% of the bar's own width.
        for (const r of all) r.amounts.forEach((v, i) => expect(Math.abs(v / (whole?.amounts[i] ?? 0) / r.width - 1)).toBeLessThan(0.01));
    };
    check();
    press(c, "Tonnes");
    check();
    expect(c.querySelector(".mm-robots .mk-own")?.textContent).toBe("our estimate, oxide weight");
    expect([...c.querySelectorAll(".mm-robot-value > b")].map((b) => b.textContent)).toEqual(["1.54 kt", "10.4 kt", "24 kt", "100.6 kt"]);
});

test("the cobalt share names the batteries it counts", () => {
    const { container: c } = render(<MetalMarket />);
    expect([...c.querySelectorAll(".mm-part")].map((p) => p.textContent)).toContain("EV and device batteries, by weight, our estimate75%");
});

test("the magnet Sankeys' hidden tables stay in the unit on show", () => {
    const { container: c } = render(<MetalMarket />);
    const cells = () => [...c.querySelectorAll(".mm-years .fk-sr td:not(:last-child)")].map((d) => d.textContent ?? "");
    expect(cells().every((t) => t.startsWith("$"))).toBe(true);
    expect(cells().slice(0, 2)).toEqual(["$3.99B", "$3.99B"]);
    press(c, "Tonnes");
    expect(cells().every((t) => !t.includes("$"))).toBe(true);
    expect(cells().slice(0, 2)).toEqual(["119.2 kt", "119.2 kt"]);
});

test("the magnet Sankeys' hidden tables say which years are projected", () => {
    const { container: c } = render(<MetalMarket />);
    expect([...c.querySelectorAll(".mm-years caption")].map((x) => x.textContent)).toEqual(["2020", "2030, projected", "2050, projected"]);
    // On screen the tag says it, so the readout stays the bare year.
    expect([...c.querySelectorAll(".mm-years .fk-readout-name")].map((x) => x.textContent)).toEqual(["2020", "2030", "2050"]);
});

test("everything still ahead is tagged and hatched, and the past is solid", () => {
    const { container: c } = render(<MetalMarket />);
    const tagged = (selector: string) => [...c.querySelectorAll(selector)].map((x) => x.querySelector(".pj-tag") !== null);
    expect(c.querySelectorAll(".pj-legend li")).toHaveLength(2);
    // Past years stand alone; every later year shares one tagged block.
    expect(tagged(".mm-later")).toEqual([true, true]);
    expect([...c.querySelectorAll(".mm-maps h4")].map((h) => [h.textContent, h.closest(".pj-zone") !== null])).toEqual([["2020", false], ["2030", true], ["2050", true]]);
    expect([...c.querySelectorAll(".mm-maps li")].map((x) => x.querySelectorAll(".su-tile.is-projected").length)).toEqual([0, 7, 7]);
    expect([...c.querySelectorAll(".mm-years .fk-sankey")].map((s) => s.closest(".pj-zone") !== null)).toEqual([false, true, true]);
    expect(tagged(".mm-robots li")).toEqual([false, true, true, false]);
    expect(c.querySelectorAll(".pch-zone-tag")).toHaveLength(2);
    press(c, "Cobalt");
    expect(c.querySelectorAll(".pch-zone-tag")).toHaveLength(2);
    press(c, "Tonnes");
    expect(c.querySelectorAll(".pch-zone-tag")).toHaveLength(2);
});

test("robots and the neodymium treemap show dollars first", () => {
    const { container: c } = render(<MetalMarket />);
    expect([...c.querySelectorAll(".mm-robot-value > b")].map((b) => b.textContent)).toEqual(["$84M", "$570M", "$1.32B", "$5.53B"]);
    press(c, "Neodymium by use");
    expect(c.querySelector(".mm-readout")?.textContent).toBe("Robots take $500M, 9%, our estimate");
    const robot = [...c.querySelectorAll(".mm-folds .su-tile")].find((t) => t.textContent?.startsWith("Industrial robots"));
    fireEvent.focus(robot as Element);
    expect(c.querySelector(".mm-readout")?.textContent).toContain("Industrial robots $440M · 8%");
});

test("ValueSankey keeps its totals and colours when the new options are unused", () => {
    const { container: c } = render(<ValueSankey label="Cost" nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} links={[{ source: "a", target: "b", value: 12 }]} />);
    expect(c.querySelector(".fk-readout")?.textContent).toBe("Cost$12");
    expect(c.querySelector(".fk-link")?.hasAttribute("style")).toBe(false);
});
