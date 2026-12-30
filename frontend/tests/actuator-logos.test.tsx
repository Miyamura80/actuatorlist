import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { makerOf } from "../../src/brands";
import { curveRuns } from "../../src/benchmarks";
import { getTrendChart } from "../../src/trends";
import { ActuatorLogo, MotorLogo } from "../src/components/logos/ActuatorLogo";
import { BrandBadge } from "../src/components/BrandBadge";
import { ACTUATORS } from "../src/lib/data";
import { Benchmarks } from "../src/pages/benchmarks/Benchmarks";
import { Prices } from "../src/pages/prices/Prices";
import { Sdk } from "../src/pages/sdk/Sdk";
import { TrendFigure } from "../src/pages/trends/TrendFigure";

// Wherever the site names an actuator, its maker's logo sits beside it once.

const setURL = (path: string) =>
    (window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`http://localhost${path}`);
const logoIn = (el: Element | null) => el?.querySelectorAll(".company-logo").length;
// The name a logo announces, or null when it is decorative.
const spoken = (el: Element | null) =>
    el?.querySelector("img.company-logo")?.getAttribute("alt") || el?.querySelector(".company-logo[aria-label]")?.getAttribute("aria-label") || null;

afterEach(cleanup);

test("a logo is decorative when the maker is printed, and names it otherwise", () => {
    expect(spoken(render(<ActuatorLogo id="cubemars-ak80-9" />).container)).toBe("CubeMars");
    expect(spoken(render(<ActuatorLogo id="robstride-04" />).container)).toBeNull();
    expect(render(<ActuatorLogo id="no-such-part" />).container.innerHTML).toBe("");
});

test("a rebadged part shows who built it", () => {
    const oem = ACTUATORS.find((a) => a.brand.includes("OEM"));
    if (!oem) throw new Error("no OEM part in the catalog");
    expect(spoken(render(<ActuatorLogo id={oem.id} />).container)).toBe("Feetech");
    const badge = render(<BrandBadge brand={oem.brand} />).container.querySelector(".brand-badge");
    expect(badge?.getAttribute("title")).toBe(oem.brand);
    expect(badge?.lastElementChild?.textContent).toBe("Feetech");
});

test("a robot's motor shows its maker only when that is not the robot's brand", () => {
    expect(logoIn(render(<MotorLogo motor="RobStride 04" robotBrand="K-Scale Labs" />).container)).toBe(1);
    expect(spoken(render(<MotorLogo motor="EC-A4310-P2-36" robotBrand="Menlo Research" />).container)).toBe("ENCOS");
    expect(logoIn(render(<MotorLogo motor="Unitree M107" robotBrand="Unitree Robotics" />).container)).toBe(0);
    expect(logoIn(render(<MotorLogo motor="Undisclosed, M class" robotBrand="Figure AI" />).container)).toBe(0);
});

test("/benchmarks: one logo per row, curve button, legend entry and run", () => {
    setURL("/benchmarks");
    const c = render(<Benchmarks />).container;
    for (const sel of [".bm-leader li", ".bm-delta li", ".bm-picks button", ".bm-run summary"]) {
        const rows = [...c.querySelectorAll(sel)];
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.map(logoIn)).toEqual(rows.map(() => 1));
    }
    expect(c.querySelectorAll(".bm-picks button")).toHaveLength(curveRuns().length);
    const legends = [...c.querySelectorAll(".bm-legend li")];
    expect(legends.length).toBeGreaterThan(1);
    expect(legends.every((l) => logoIn(l) === 1)).toBe(true);
});

test("/prices: a logo per brand row, none per country, one per model and in the panel", () => {
    setURL("/prices?view=compare");
    const view = render(<Prices />);
    const labels = () => [...view.container.querySelectorAll(".pr-box-label")];
    expect(labels().some((l) => logoIn(l))).toBe(false);
    act(() => { fireEvent.click(view.getByRole("button", { name: "Brand" })); });
    expect(labels().length).toBeGreaterThan(1);
    expect(labels().every((l) => logoIn(l) === 1)).toBe(true);
    cleanup();
    setURL("/prices?type=integrated-joint&actuator=robstride-04");
    const list = render(<Prices />).container;
    const models = [...list.querySelectorAll(".pr-model")];
    expect(models.length).toBeGreaterThan(1);
    expect(models.every((m) => logoIn(m) === 1)).toBe(true);
    expect(logoIn(list.querySelector("dialog header"))).toBe(1);
});

test("/sdk scores each vendor's software, so a reseller keeps its own logo", () => {
    setURL("/sdk");
    // Static markup: the test DOM loads no images, so live logos turn to initials.
    const doc = document.createElement("div");
    doc.innerHTML = renderToStaticMarkup(<Sdk />);
    const srcs = (brand: string) => [...doc.querySelectorAll("th .with-logo")].filter((n) => n.textContent?.startsWith(brand)).map((n) => n.querySelector("img")?.getAttribute("src"));
    expect(new Set(srcs("Waveshare"))).toEqual(new Set(["/logos/brands/waveshare.png"]));
    expect(new Set(srcs("Feetech"))).toEqual(new Set(["/logos/brands/feetech.png"]));
});

test("/sdk and /trends: a logo beside each brand and priced series", () => {
    setURL("/sdk");
    const c = render(<Sdk />).container;
    const names = [...c.querySelectorAll(".sdk-name")];
    expect(names.length).toBeGreaterThan(1);
    expect(names.every((n) => logoIn(n) === 1)).toBe(true);
    const chart = getTrendChart("actuator-prices");
    if (!chart) throw new Error("no price chart");
    const legend = [...render(<TrendFigure chart={chart} />).container.querySelectorAll(".tr-legend li")];
    expect(legend).toHaveLength(chart.series.length);
    expect(legend.every((l) => logoIn(l) === 1 && l.querySelector(".tr-swatch"))).toBe(true);
});

test("every catalog brand has a maker with a logo or initials", () => {
    for (const a of ACTUATORS) expect(makerOf(a.brand).length).toBeGreaterThan(1);
});
