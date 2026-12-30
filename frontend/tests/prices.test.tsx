import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { mountApp } from "../src/startup";
import { Prices } from "../src/pages/prices/Prices";
import { sortRows } from "../src/pages/prices/ModelsView";
import { PriceSparkline } from "../src/components/prices/PriceSparkline";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";
import { money } from "../src/pages/prices/chart";
import { ACTUATORS } from "../../src/catalog";
import { historyFor, metalsOverlay, priceBoard, typeFinding, verdictText } from "../../src/prices";

afterEach(cleanup);

function setUrl(url: string) {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL(url);
}

test("the app routes /prices to the prices page", async () => {
    setUrl("http://localhost:1/prices");
    document.body.innerHTML = '<div id="root"></div>';
    const root = document.getElementById("root")!;
    let mounted: Awaited<ReturnType<typeof mountApp>> | undefined;
    try {
        await act(async () => {
            mounted = await mountApp(root);
        });
        expect(root.querySelector("h1")?.textContent).toBe("Are robot actuators getting cheaper?");
    } finally {
        await act(async () => {
            mounted?.unmount();
        });
        document.body.innerHTML = "";
    }
});

const q = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel) as T;
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const ids = () => all("[data-model]").map((a) => a.dataset.model);

test("opens on the computed answer and one row per type", () => {
    setUrl("http://localhost:1/prices");
    render(<Prices />);
    const { types, verdict } = priceBoard();
    expect(q(".pr-answer").textContent).toContain(verdictText(verdict).rest);
    expect(all("[data-type]").map((a) => a.dataset.type)).toEqual(types.map((t) => t.category));
    expect(all(".pr-line")).toHaveLength(types.filter((t) => t.index.length).length);
});

test("a click anywhere on a type opens its list, the Back button leaves it, and focus follows", async () => {
    setUrl("http://localhost:1/prices?utm_source=x");
    render(<Prices />);
    const type = priceBoard().types[0]!;
    // A tap on the chart reads a month and stays.
    fireEvent.pointerDown(q(".pr-line"), { pointerType: "touch" });
    fireEvent.click(q(".pr-line"));
    expect(window.location.search).toBe("?utm_source=x");
    fireEvent.click(q(".pr-row .pr-price"));
    expect(window.location.search).toBe("?utm_source=x&type=smart-servo");
    expect(document.activeElement?.tagName).toBe("H1");
    expect(q(".pr-answer").textContent).toContain(typeFinding(type).lead);
    expect(all(".pr-model")).toHaveLength(type.rows.length);
    fireEvent.click(q(".pr-model .is-price"));
    expect(new URLSearchParams(window.location.search).get("actuator")).toBe(ids()[0] as string);
    expect(q("dialog").hasAttribute("open")).toBe(true);
    // The list stays behind the panel.
    expect(all(".pr-model")).toHaveLength(type.rows.length);
});

test("closing the panel or leaving a list on a direct visit goes to the view behind", async () => {
    window.history.replaceState(null, "");
    setUrl("http://localhost:1/prices?type=smart-servo&actuator=dynamixel-xm430-w350-t");
    render(<Prices />);
    fireEvent.click(q("dialog button[aria-label='Close']"));
    await waitFor(() => expect(window.location.search).toBe("?type=smart-servo"));
    expect(document.querySelector("dialog")).toBeNull();
    expect((document.activeElement as HTMLElement).dataset.model).toBe("dynamixel-xm430-w350-t");
    fireEvent.click(q(".pr-back"));
    expect(window.location.search).toBe("");
    expect((document.activeElement as HTMLElement).dataset.type).toBe("smart_servo");
});

test("models without a comparable price stand last, and a type without any drops the change columns", () => {
    setUrl("http://localhost:1/prices?type=smart-servo");
    render(<Prices />);
    const { types } = priceBoard();
    const servos = types.find((t) => t.category === "smart_servo")!;
    const early = servos.rows.filter((r) => !r.all).map((r) => r.id);
    expect(ids().slice(-early.length)).toEqual(early);
    expect(all(".is-early .pr-model")).toHaveLength(early.length);
    fireEvent.click(all(".pr-board thead button").find((b) => b.textContent === "Price now") as HTMLElement);
    expect(ids()).toEqual(servos.rows.map((r) => r.id));
    expect(document.querySelector(".is-early")).toBeNull();
    cleanup();
    const none = types.find((t) => t.rows.every((r) => !r.all));
    if (!none) return;
    setUrl(`http://localhost:1/prices?type=${none.category}`);
    render(<Prices />);
    expect(q(".pr-answer").textContent).toContain("Too early to say");
    expect(document.querySelector(".is-year, .is-early, .pr-nil")).toBeNull();
});

test("rows without a value sort last both ways", () => {
    const { rows, verdict } = priceBoard();
    for (const desc of [true, false]) {
        const sorted = sortRows(rows, "all", desc);
        expect(sorted.findIndex((r) => !r.all)).toBe(verdict.known);
        expect(sorted.slice(verdict.known).every((r) => !r.all)).toBe(true);
    }
});

test("?actuator=<id> opens that actuator's chart and every dated source", () => {
    setUrl("http://localhost:1/prices?actuator=dynamixel-xm430-w350-t");
    render(<Prices />);
    const points = historyFor("dynamixel-xm430-w350-t");
    const rows = all(".pr-sources tbody tr");
    expect(rows).toHaveLength(points.length);
    expect(rows.every((r) => r.querySelector("a[href]"))).toBe(true);
    expect(q(".pr-panel-facts").textContent).toMatch(/^Past year: .+ Per unit of torque: \$/);
    expect(all("dialog .pr-step-dot")).toHaveLength(points.length);
});

test("an actuator without a price says so", () => {
    const id = ACTUATORS.find((a) => historyFor(a.id).length === 0)?.id as string;
    expect(id).toBeTruthy();
    setUrl(`http://localhost:1/prices?actuator=${id}`);
    render(<Prices />);
    expect(q("dialog").textContent).toContain("No dated price for this actuator yet.");
});

test("old ?view= links open the folded chart they meant; unknown values show the page", () => {
    setUrl("http://localhost:1/prices?view=compare");
    render(<Prices />);
    expect(q("#pr-compare-title").textContent).toContain("by country");
    fireEvent.click(all(".pr-controls button").find((b) => b.textContent === "Brand") as HTMLElement);
    expect(q("#pr-compare-title").textContent).toContain("by brand");
    cleanup();
    setUrl("http://localhost:1/prices?view=metals");
    render(<Prices />);
    expect(q(".pr-caution").textContent).toContain("Correlation is not causation");
    expect(all(".pr-lags tbody tr")).toHaveLength(metalsOverlay().lags.length);
    cleanup();
    for (const search of ["?view=trend", "?type=nope", "?actuator=nope"]) {
        setUrl(`http://localhost:1/prices${search}`);
        render(<Prices />);
        expect(all(".pr-row")).toHaveLength(priceBoard().types.length);
        expect(document.querySelector("dialog, .fold[open]")).toBeNull();
        cleanup();
    }
});

test("money rounds before picking a format", () => {
    expect(money(999.6)).toBe("$1,000");
    expect(money(1234.5)).toBe("$1,235");
    expect(money(99.5)).toBe("$99.50");
});

test("actuator pages show a sparkline linking to the history", () => {
    setUrl("http://localhost:1/actuators/dynamixel-xm430-w350-t");
    const view = render(<ActuatorPage id="dynamixel-xm430-w350-t" />);
    const link = view.container.querySelector(".part-tile .pr-spark-link") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/prices?actuator=dynamixel-xm430-w350-t");
    expect(link.querySelector("svg path")).toBeTruthy();
    expect(link.getAttribute("aria-label")).toContain("Price history");
    // One price: a link, no line. No price: nothing.
    // Picked from the data, so the test holds as snapshots add points.
    const single = ACTUATORS.find((a) => historyFor(a.id).filter((p) => !p.outOfStock).length === 1);
    if (single) {
        const one = render(<PriceSparkline id={single.id} />);
        expect(one.container.querySelector("a")).toBeTruthy();
        expect(one.container.querySelector("svg")).toBeNull();
    }
    const none = render(<PriceSparkline id="no-such-actuator" />);
    expect(none.container.innerHTML).toBe("");
});
