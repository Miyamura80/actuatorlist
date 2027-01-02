import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { CNC_MAKERS, DEMAND } from "../../src/supply-chain/cnc";
import { Cnc } from "../src/pages/supply-chain/cnc/Cnc";

afterEach(cleanup);

const first = (c: HTMLElement) => c.querySelector(".cnc-table tbody th")?.textContent ?? "";

test("one bar per year, and a press reads that year out", () => {
    const view = render(<Cnc />);
    const c = view.container;
    const bars = () => c.querySelectorAll<HTMLElement>(".cnc-bars button");
    const read = () => c.querySelector(".cnc-read")?.textContent ?? "";
    expect(bars()).toHaveLength(DEMAND[0].points.length);
    expect(read()).toContain("January to November 2026");
    fireEvent.click(view.getByRole("button", { name: /^2020/ }));
    expect(read()).toContain("$6.01B");
    expect(read()).toContain("¥901.8B");
    fireEvent.click(view.getByRole("button", { name: "World" }));
    expect(bars()).toHaveLength(DEMAND[1].points.length);
    expect(read()).toContain("$70B");
});

test("every maker has a share; the table sorts and swaps icons for numbers", () => {
    const view = render(<Cnc />);
    const c = view.container;
    expect(c.querySelectorAll(".cnc-table tbody tr")).toHaveLength(CNC_MAKERS.length);
    expect(c.querySelectorAll(".barchart .bar")).toHaveLength(CNC_MAKERS.filter((m) => m.revenue !== null).length);
    expect(first(c)).toContain("DMG Mori");
    fireEvent.click(view.getByRole("button", { name: /^Total revenue/ }));
    expect(first(c)).toContain("JTEKT");
    expect(c.querySelectorAll(".cnc-table .tier").length).toBeGreaterThan(0);
    fireEvent.click(view.getByRole("button", { name: "Numbers" }));
    expect(c.querySelectorAll(".cnc-table .tier")).toHaveLength(0);
    expect(c.textContent).not.toContain(String.fromCharCode(0x2014));
});

test("a footnote opens the folded source list", () => {
    const { container: c } = render(<Cnc />);
    const fold = c.querySelector<HTMLDetailsElement>(".cnc-sources");
    expect(fold?.open).toBe(false);
    fireEvent.click(c.querySelector(".cnc-refs a") as Element);
    expect(fold?.open).toBe(true);
});
