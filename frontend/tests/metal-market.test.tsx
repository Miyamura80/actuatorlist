import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ValueSankey } from "../src/components/flows/ValueSankey";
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
    expect(c.querySelectorAll(".mk-chart")).toHaveLength(2);
    expect(c.querySelectorAll(".fk-sankey")).toHaveLength(4);
    expect(c.querySelectorAll(".su-map")).toHaveLength(1);
    expect(c.querySelectorAll(".cta-primary")).toHaveLength(1);
});

test("dollars lead: every size card and both charts open on value, with tonnes one press away", () => {
    const { container: c } = render(<MetalMarket />);
    for (const big of c.querySelectorAll(".mm-big")) expect(big.textContent).toContain("$");
    const tabs = [...c.querySelectorAll(".mm-outlook .mt-seg")].map((g) => [...g.querySelectorAll("button")].map((b) => b.textContent));
    expect(tabs).toEqual([["Rare earths, $", "Cobalt, $", "Rare earths, t", "Cobalt, t"], ["Magnets, $", "Magnets, t"]]);
    const titles = () => [...c.querySelectorAll(".mk-head h3")].map((h) => h.textContent);
    expect(titles()).toEqual(["Value of magnet rare earth oxides consumed", "Rare earth magnet sales"]);
    press(c, "Rare earths, t");
    expect(titles()[0]).toBe("Demand for the magnet rare earths");
});

test("sources behind closed tabs are numbered and listed from the start", () => {
    const { container: c } = render(<MetalMarket />);
    const listed = () => c.querySelectorAll(".sc-sources li").length;
    const before = listed();
    expect(before).toBeGreaterThan(10);
    expect(c.querySelector(".sc-sources")?.textContent).toContain("Adamas Intelligence");
    press(c, "Rare earths, t");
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
    expect(nodes).toContain("SmCo magnets: not priced · 97%");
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

test("the magnet years stand side by side in dollars, with tonnes second", () => {
    const { container: c } = render(<MetalMarket />);
    const years = [...c.querySelectorAll(".mm-years .fk-sankey")];
    expect(years.map((y) => y.querySelector(".fk-readout")?.textContent)).toEqual(["2020$3.99B · 119.2 kt", "2030 projected$13B · 387 kt", "2050 projected$25.2B · 753.1 kt"]);
    expect(years.map((y) => labels(y, ".fk-node-hit").find((l) => l.startsWith("EV motors")))).toEqual(["EV motors: $240M · 7.3 kt", "EV motors: $3.82B · 114.1 kt", "EV motors: $8.9B · 266 kt"]);
});

test("robots and the neodymium treemap show dollars first", () => {
    const { container: c } = render(<MetalMarket />);
    expect([...c.querySelectorAll(".mm-robot-value > b")].map((b) => b.textContent)).toEqual(["$84M", "$570M", "$1.32B", "$5.53B"]);
    press(c, "Neodymium by use");
    expect(c.querySelector(".mm-readout")?.textContent).toBe("Robots take $500M, 9%, our estimate");
    const robot = [...c.querySelectorAll(".su-tile")].find((t) => t.textContent?.startsWith("Industrial robots"));
    fireEvent.focus(robot as Element);
    expect(c.querySelector(".mm-readout")?.textContent).toContain("Industrial robots $440M · 8%");
});

test("ValueSankey keeps its totals and colours when the new options are unused", () => {
    const { container: c } = render(<ValueSankey label="Cost" nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} links={[{ source: "a", target: "b", value: 12 }]} />);
    expect(c.querySelector(".fk-readout")?.textContent).toBe("Cost$12");
    expect(c.querySelector(".fk-link")?.hasAttribute("style")).toBe(false);
});
