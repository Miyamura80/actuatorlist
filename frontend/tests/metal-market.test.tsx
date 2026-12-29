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

test("renders four sections, two Sankeys, a treemap, the charts and one call to action", () => {
    const { container: c } = render(<MetalMarket />);
    expect(c.querySelector("h1")?.textContent).toBe("Magnet metal market");
    expect(c.querySelectorAll(".mt-sec")).toHaveLength(4);
    expect(c.querySelectorAll(".mk-chart")).toHaveLength(2);
    expect(c.querySelectorAll(".fk-sankey")).toHaveLength(2);
    expect(c.querySelectorAll(".su-map")).toHaveLength(1);
    expect(c.querySelectorAll(".cta-primary")).toHaveLength(1);
});

test("dollars lead: every size card and both charts open on value, with tonnes one press away", () => {
    const { container: c } = render(<MetalMarket />);
    for (const big of c.querySelectorAll(".mm-big")) expect(big.textContent).toContain("$");
    const tabs = [...c.querySelectorAll(".mm-outlook .mt-seg")].map((g) => [...g.querySelectorAll("button")].map((b) => b.textContent));
    expect(tabs).toEqual([["Value", "Tonnes", "Cobalt"], ["Value", "Tonnes"]]);
    const titles = () => [...c.querySelectorAll(".mk-head h3")].map((h) => h.textContent);
    expect(titles()).toEqual(["Value of magnet rare earth oxides consumed", "Rare earth magnet sales"]);
    press(c, "Tonnes");
    expect(titles()[0]).toBe("Demand for the magnet rare earths");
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

test("metal uses name each metal's own share, never a sum of unlike shares", () => {
    const { container: c } = render(<MetalMarket />);
    const labels = [...c.querySelectorAll(".fk-node-hit")].map((n) => n.getAttribute("aria-label"));
    expect(labels).toContain("NdFeB magnets: Nd 80% · Dy 100% · Tb 90%");
    expect(labels).toContain("EV batteries: Co 41%");
});

test("the magnet Sankey switches year and the treemap switches subject", () => {
    const { container: c } = render(<MetalMarket />);
    const label = (start: string) => [...c.querySelectorAll(".fk-node-hit")].map((n) => n.getAttribute("aria-label")).find((l) => l?.startsWith(start));
    expect(label("EV motors")).toContain("7.3 kt · 6%");
    press(c, "2050 projected");
    expect(label("EV motors")).toContain("266 kt · 35%");
    press(c, "Neodymium by use");
    expect(c.querySelector(".mm-readout")?.textContent).toBe("Robots take 9%, our estimate");
    const robot = [...c.querySelectorAll(".su-tile")].find((t) => t.textContent?.startsWith("Industrial robots"));
    fireEvent.focus(robot as Element);
    expect(c.querySelector(".mm-readout")?.textContent).toContain("Industrial robots 8%");
});

test("ValueSankey keeps its totals and colours when the new options are unused", () => {
    const { container: c } = render(<ValueSankey label="Cost" nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} links={[{ source: "a", target: "b", value: 12 }]} />);
    expect(c.querySelector(".fk-readout")?.textContent).toBe("Cost$12");
    expect(c.querySelector(".fk-link")?.hasAttribute("style")).toBe(false);
});
