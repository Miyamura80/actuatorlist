import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { heatLeftOut, heatRuns, heldFor } from "../../src/benchmarks/heat";
import { HighlightCards } from "../src/components/HighlightCards";
import { ACTUATORS } from "../src/lib/data";
import { HeatCurves } from "../src/pages/heat/HeatCurves";

afterEach(cleanup);

const pointCount = heatRuns().reduce((n, r) => n + (r.thermal?.length ?? 0), 0);

test("draws every point of every charted run, named and linked", () => {
    const { container: c } = render(<HeatCurves />);
    expect(c.querySelector("h1")?.textContent).toBe("Heat curves");
    expect(c.querySelectorAll(".hc-chart .bm-series")).toHaveLength(heatRuns().length);
    expect(c.querySelectorAll(".bm-dot")).toHaveLength(pointCount);
    // One link per curve at its end, each curve in a colour of its own.
    expect([...c.querySelectorAll(".hc-label")].map((a) => a.getAttribute("href"))).toEqual(heatRuns().map((r) => `/actuators/${r.actuatorId}`));
    expect(new Set([...c.querySelectorAll(".hc-chart .bm-series polyline")].map((l) => l.getAttribute("stroke"))).size).toBe(heatRuns().length);
    // Open markers are exactly the torques held without reaching the limit.
    const open = heatRuns().flatMap((r) => (r.thermal ?? []).filter((p) => p.tToLimitS === null)).length;
    expect(c.querySelectorAll('.bm-dot[fill="var(--black)"]')).toHaveLength(open);
    expect(c.textContent).toContain("Maker-published");
    expect(c.textContent).toContain("not a ranking");
    expect(c.textContent).not.toContain(String.fromCharCode(0x2014));
});

test("a point reads out by keyboard, and arrow keys move between points and curves", () => {
    const { container: c } = render(<HeatCurves />);
    const stops = c.querySelectorAll<SVGElement>('.bm-dot[tabindex="0"]');
    expect(stops).toHaveLength(1);
    const run = heatRuns()[0];
    const second = run?.thermal?.[1];
    const next = heatRuns()[1];
    if (!stops[0] || !run || !second || !next) throw new Error("no points");
    stops[0].focus();
    fireEvent.keyDown(stops[0], { key: "ArrowRight" });
    const tip = () => c.querySelector(".hc-tip")?.textContent ?? "";
    expect(tip()).toContain(`${second.torqueNm} N·m`);
    expect(tip()).toContain(heldFor(run, second));
    expect(document.activeElement?.getAttribute("aria-label")).toContain(`${second.torqueNm} N·m ${heldFor(run, second)}`);
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
    expect(document.activeElement?.closest(".bm-series")?.getAttribute("data-series")).toBe(next.actuatorId);
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect(c.querySelector(".hc-tip")).toBeNull();
});

test("a tap reads the nearest point, and a tap on empty chart clears it", () => {
    const { container: c } = render(<HeatCurves />);
    const chart = c.querySelector(".hc-chart") as HTMLElement;
    const dot = c.querySelector('[data-point="1-2"]') as SVGElement;
    const p = heatRuns()[1]?.thermal?.[2];
    fireEvent.click(chart, { clientX: Number(dot.getAttribute("cx")) + 2, clientY: Number(dot.getAttribute("cy")) - 2 });
    expect(c.querySelector(".hc-tip")?.textContent).toContain(`${p?.torqueNm} N·m`);
    fireEvent.click(chart, { clientX: 5, clientY: 5 });
    expect(c.querySelector(".hc-tip")).toBeNull();
});

test("% of peak puts every curve's peak on one line", () => {
    const view = render(<HeatCurves />);
    const top = () => new Set([...view.container.querySelectorAll('[data-point$="-0"]')].map((d) => d.getAttribute("cy")));
    expect(top().size).toBeGreaterThan(1);
    fireEvent.click(view.getByRole("button", { name: "% of peak" }));
    expect(top().size).toBe(1);
});

test("conditions, sources and the runs left out sit in closed folds", () => {
    const { container: c } = render(<HeatCurves />);
    const folds = [...c.querySelectorAll<HTMLDetailsElement>(".hc-more details")];
    expect(folds.map((f) => f.open)).toEqual([false, false]);
    expect(folds[0]?.querySelectorAll("tbody tr")).toHaveLength(heatRuns().length);
    for (const r of heatRuns()) expect(folds[0]?.querySelector(`a[href="${r.source?.url}"]`)).toBeTruthy();
    expect(folds[1]?.querySelectorAll("li")).toHaveLength(heatLeftOut().length);
    expect(folds[1]?.textContent).toContain("match the RS02 manual entry for entry");
    expect(c.querySelector('.hc-chart [data-series="robstride-01"]')).toBeNull();
});

test("the home page highlights chart every curve, under a link to the page", () => {
    const { container: c } = render(<HighlightCards actuators={ACTUATORS} onSelect={() => {}} />);
    // After the three charts, which stay where they were.
    expect([...c.querySelectorAll(".highlights h3")].map((h) => h.textContent)).toEqual(["Torque density", "Peak torque", "Value", "Heat curves", "Best SDKs"]);
    const card = c.querySelector(".hi-heat");
    expect(card?.querySelector("a.hi-head")?.getAttribute("href")).toBe("/heat");
    expect([...(card?.querySelectorAll(".hc-label") ?? [])].map((a) => a.getAttribute("href"))).toEqual(heatRuns().map((r) => `/actuators/${r.actuatorId}`));
    expect(card?.querySelectorAll(".bm-dot")).toHaveLength(pointCount);
    expect(card?.textContent).toContain("Makers' own tests");
    expect(card?.textContent).toContain("not a ranking");
});
