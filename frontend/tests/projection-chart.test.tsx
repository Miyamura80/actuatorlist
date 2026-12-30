import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { MarketSeries } from "../../src/market/types";
import { FundingTreemap } from "../src/components/treemap/FundingTreemap";
import { ProjectionChart } from "../src/components/market/ProjectionChart";
import { lastActualYear, layoutProjection } from "../src/components/market/projection-layout";

afterEach(cleanup);

const BOX = { width: 600, height: 300, pad: { l: 40, r: 40, t: 20, b: 20 } };
const A: MarketSeries = {
    id: "a",
    label: "Bank A",
    sources: ["a"],
    unit: "USD bn",
    scope: "Robots only.",
    published: "2024-01",
    points: [
        { year: 2022, value: 2, kind: "actual" },
        { year: 2023, value: 3, kind: "actual" },
        { year: 2030, value: 20, low: 10, high: 40, kind: "projection" },
        { year: 2035, value: 38, low: 20, high: 60, kind: "projection" },
    ],
};
const B: MarketSeries = { id: "b", label: "Bank B", sources: ["b"], unit: "USD bn", scope: "All.", points: [{ year: 2035, value: 38.2, low: 30, high: 45, kind: "projection" }] };

test("counted years join solid, projections dashed, ranges shade", () => {
    const { series, lastActual } = layoutProjection([A, B], BOX);
    expect(series[0]?.segments.map((s) => s.dashed)).toEqual([false, true, true]);
    expect(series[0]?.bands).toHaveLength(1);
    expect(series[1]?.bands).toHaveLength(0);
    expect(series[1]?.whiskers).toHaveLength(1);
    expect(lastActual).toBe(2023);
});

test("the divider falls back to estimates and vanishes for pure forecasts", () => {
    expect(lastActualYear([{ ...A, points: [{ year: 2024, value: 1, kind: "estimate" }] }])).toBe(2024);
    expect(lastActualYear([B])).toBeNull();
});

test("end labels in one column do not overlap", () => {
    const [a, b] = layoutProjection([A, B], BOX).series;
    expect(Math.abs((a?.end.y ?? 0) - (b?.end.y ?? 0))).toBeGreaterThanOrEqual(13);
});

test("an earlier start leaves the years without a figure empty", () => {
    const { years, x } = layoutProjection([A], BOX, false, 2020);
    expect(years[0]).toBe(2022);
    expect(x(2022)).toBeGreaterThan(layoutProjection([A], BOX).x(2022));
});

test("series in different units are refused", () => {
    expect(() => layoutProjection([A, { ...B, unit: "units" }], BOX)).toThrow("one unit");
});

test("a year reads out by focus and arrow keys, and every figure is in the table", () => {
    const { container } = render(<ProjectionChart title="Market" series={[A, B]} format={(v) => `$${v}B`} renderSources={(s) => <sup>{s.sources[0]}</sup>} />);
    const hits = [...container.querySelectorAll<HTMLButtonElement>(".pch-hit")];
    expect(hits.map((h) => h.tabIndex)).toEqual([0, -1, -1, -1]);
    fireEvent.focus(hits[0] as HTMLButtonElement);
    expect(container.querySelector(".pch-tip")?.textContent).toContain("2022");
    fireEvent.keyDown(hits[0] as HTMLButtonElement, { key: "End" });
    expect(document.activeElement).toBe(hits[3] as HTMLButtonElement);
    const tip = container.querySelector(".pch-tip")?.textContent;
    expect(tip).toContain("Bank A$38B");
    expect(tip).toContain("Projected, $30B to $45B");
    expect(container.querySelectorAll(".pch-table tbody tr")).toHaveLength(5);
    expect(container.querySelector(".pch-legend li")?.textContent).toBe("Bank Aa");
});

test("a legend entry singles out its series", () => {
    const { container } = render(<ProjectionChart title="Market" series={[A, B]} />);
    fireEvent.click(container.querySelector(".pch-legend button") as HTMLButtonElement);
    expect([...container.querySelectorAll(".pch-series")].map((g) => g.classList.contains("is-dim"))).toEqual([false, true]);
});

test("scope, date and note sit behind one info icon by the title", () => {
    const view = render(<ProjectionChart title="Market" note="Log scale." series={[A, B]} />);
    expect(view.container.querySelectorAll(".info-tip")).toHaveLength(1);
    const text = view.container.querySelector(".info-tip-text")?.textContent;
    for (const part of ["Log scale.", "Bank A Robots only. Published 2024-01.", "Bank B All."]) expect(text).toContain(part);
});

test("the popup skips what the note or the label already says", () => {
    const short: MarketSeries[] = [
        { ...A, brief: "" },
        { ...B, label: "Bank B (2024)", published: "2024-03", brief: "" },
        { ...B, id: "c", label: "Bank C", brief: "Arms too." },
    ];
    const { container } = render(<ProjectionChart title="Market" note="Robots only." series={short} />);
    const lines = [...container.querySelectorAll(".info-tip-text > span")].map((l) => l.textContent);
    expect(lines).toEqual(["Robots only.", "Bank A Published 2024-01.", "Bank C Arms too.", "Only the dots are figures; the lines just join them."]);
});

test("our own series is tagged, and only published figures show every digit", () => {
    const own: MarketSeries = { ...B, id: "own", own: true };
    const { container } = render(<ProjectionChart title="Market" series={[A, own]} format={() => "short"} formatExact={() => "exact"} />);
    expect([...container.querySelectorAll(".pch-legend li")].map((l) => l.textContent?.includes("our estimate"))).toEqual([false, true]);
    expect([...container.querySelectorAll(".pch-table tbody tr td:nth-child(3)")].map((c) => c.textContent)).toEqual(["exact", "exact", "exact", "exact", "short"]);
});

test("only forecasts sit in the tagged zone, and a link to one is dotted before it", () => {
    const { container, rerender } = render(<ProjectionChart title="Market" series={[A, B]} />);
    expect(container.querySelector(".pch-zone-tag")?.textContent).toBe("Projected");
    expect(container.querySelector(".pch-zone")).toBeTruthy();
    // One dotted link from 2023 plus one for 2030 to 2035, each cut off at the zone.
    for (const l of container.querySelectorAll(".pch-line.is-link")) expect(l.getAttribute("clip-path")).toContain("-past");
    expect([...container.querySelectorAll(".pch-legend .pch-dot")].map((d) => d.classList.contains("is-projected"))).toEqual([false, true]);
    rerender(<ProjectionChart title="Market" series={[{ ...A, points: A.points.slice(0, 2) }]} />);
    expect(container.querySelector(".pch-zone")).toBeNull();
    expect(container.querySelector(".pch-zone-tag")).toBeNull();
});

test("a treemap is solid unless it is projected", () => {
    const item = { id: "x", name: "X", value: 1, valueText: "$1", color: "#8fb4ff", group: "x", title: "X, $1", logo: false };
    const map = (projected?: boolean) => render(<FundingTreemap id="t" caption="Sales" items={[item]} W={200} H={200} grouped={false} projected={projected} focus={null} setFocus={() => {}} />).container;
    const [solid, later] = [map(), map(true)];
    expect(solid.querySelector(".su-tile > rect")?.getAttribute("fill")).toBe("#8fb4ff");
    expect(solid.querySelector("title")?.textContent).toBe("X, $1");
    expect(later.querySelector(".su-tile > rect")?.getAttribute("fill")).toBe("url(#su-later-t-x)");
    expect(later.querySelector(".su-tile > rect")?.getAttribute("stroke")).toBe("#8fb4ff");
    expect(later.querySelector("title")?.textContent).toBe("X, $1, projected");
});

// The site ships these stylesheets together: a shared class name once left the
// chart's tooltip at opacity 0 and its table clipped away.
test("the chart shares no class name with the map kit", async () => {
    const names = async (path: string) => new Set((await Bun.file(new URL(path, import.meta.url)).text()).match(/\.[a-z]+-[a-z-]+/g));
    const [chart, maps] = [await names("../src/components/market/projection.css"), await names("../src/components/maps/maps.css")];
    expect(chart.has(".pch-tip")).toBe(true);
    expect([...chart].filter((c) => maps.has(c))).toEqual([]);
});
