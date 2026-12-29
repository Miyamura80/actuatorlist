import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { mountApp } from "../src/startup";
import { Market } from "../src/pages/market/Market";
import { DRIVER_CHARTS, FLOW_VIEWS, jointFlows, MARKET_SCOPES, MARKET_SPLITS, SOURCES } from "../../src/market";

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
        expect(root.querySelector("h1")?.textContent).toBe("The market for robot actuators");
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

test("the driver switch swaps the chart", () => {
    const view = render(<Market />);
    for (const c of DRIVER_CHARTS) {
        fireEvent.click(view.getByRole("button", { name: c.tab }));
        expect(view.container.querySelector(`figure[aria-label="${c.title}"]`)).toBeTruthy();
    }
});

test("the 2030 view of the joint flow says what is missing", () => {
    const view = render(<Market />);
    const section = view.container.querySelector('[aria-labelledby="ma-flows"]') as HTMLElement;
    expect(section.querySelector(".ma-lead")?.textContent).not.toContain("Not counted");
    expect(section.querySelectorAll(".ma-flow-table tbody tr")).toHaveLength(jointFlows(FLOW_VIEWS[0]!).length);
    fireEvent.click(view.getByRole("button", { name: "2030, low" }));
    expect(section.textContent).toContain("Humanoids take 73%");
    const low = jointFlows(FLOW_VIEWS[1]!);
    expect([...section.querySelectorAll(".ma-flow-table tbody tr td:last-child")].map((c) => c.textContent)).toEqual(low.map((f) => f.joints.toLocaleString("en-US")));
    expect(section.querySelector(".ma-lead")?.textContent).toContain("here. Not counted: mobile robots, quadrupeds.");
    expect(section.querySelector(".info-tip-text")?.textContent).toContain("no forecast for them");
});

test("the treemap switches split and draws every tile", () => {
    const view = render(<Market />);
    const section = view.container.querySelector('[aria-labelledby="ma-splits"]') as HTMLElement;
    for (const s of MARKET_SPLITS) {
        fireEvent.click(view.getByRole("button", { name: s.tab }));
        expect(section.querySelectorAll(".su-tile")).toHaveLength(s.tiles.length);
    }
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
    const tags = (id: string) => view.container.querySelectorAll(`[aria-labelledby="${id}"] .ma-head .mk-own`).length;
    expect(tags("ma-flows")).toBe(1);
    expect(tags("ma-splits")).toBe(1);
    fireEvent.click(view.getByRole("button", { name: "Factory robots by region" }));
    expect(tags("ma-splits")).toBe(0);
    const note = view.container.querySelector('[aria-labelledby="ma-splits"] > .ma-note')?.textContent;
    expect(note).toContain("our estimate Rest of Asia, Rest of Americas, Elsewhere.");
});
