import "./happydom";
import { afterEach, expect, spyOn, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { StrictMode } from "react";
import { ActuatorsPage } from "../src/pages/actuators/ActuatorsPage";
import { ACTUATORS } from "../src/lib/data";
import { ROBOT_SHORTLISTS } from "../../src/server/agent/robot-types/shortlists";
import { axisOf, bestLine } from "../src/pages/actuators/axes";

const ids = ACTUATORS.slice(0, 5).map(a => a.id);
const setURL = (path: string) => (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL(`http://localhost${path}`);
const params = () => new URLSearchParams(window.location.search);
const checkedIds = () => ACTUATORS.filter(a => (document.querySelector(`input[aria-label="Compare ${a.name}"]`) as HTMLInputElement | null)?.checked).map(a => a.id).sort();
const tray = (view: ReturnType<typeof render>) => view.queryByRole("region", { name: "Selected actuators" });
afterEach(() => {
    cleanup();
    window.localStorage.clear();
});

const rows = (view: ReturnType<typeof render>) => [...view.container.querySelectorAll<HTMLElement>("tr[data-id]")].map(r => r.dataset.id!);
const openFilter = (view: ReturnType<typeof render>) => fireEvent.click(view.getByRole("button", { name: /^Filter/ }));
const choose = (view: ReturnType<typeof render>, group: string, option: string | RegExp) => fireEvent.click(within(view.getByRole("group", { name: group })).getByRole("button", { name: option }));

test("the table lists every part, the line first", () => {
    setURL("/actuators");
    const view = render(<ActuatorsPage />);
    expect(rows(view)).toHaveLength(ACTUATORS.length);
    const line = bestLine(ACTUATORS, axisOf("price")).map(a => a.id);
    expect(rows(view).slice(0, line.length)).toEqual(line);
    expect(view.container.querySelectorAll("tr[data-best]")).toHaveLength(line.length);
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe("Robot actuators");
    expect(view.getByRole("heading", { level: 2, name: `The ${line.length} actuators nothing beats` })).toBeTruthy();
});

test("shortlists show rated torque, mass and price per robot type, apart from incomplete parts", () => {
    setURL("/actuators");
    const view = render(<ActuatorsPage />);
    for (const { type, rows: parts } of ROBOT_SHORTLISTS) {
        const table = view.getByRole("table", { name: new RegExp(`^${type.title}`) });
        expect(within(table).getAllByRole("row")).toHaveLength(parts.length + 1);
        for (const a of parts) {
            const row = within(table).getByRole("row", { name: new RegExp(a.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) });
            expect(row.textContent).toContain(String(a.rated_torque_nm));
            expect(row.textContent).toContain(`$${Math.round(a.price_usd!).toLocaleString("en-US")}`);
        }
    }
    const incomplete = view.getByText("Parts that are not complete joints").closest("details")!;
    expect(incomplete.querySelector('a[href="/actuators/nabtesco-rv-42n"]')).not.toBeNull();
    fireEvent.click(view.container.querySelector(".rs-card tbody a")!);
    expect(params().get("sel")).toBe(ROBOT_SHORTLISTS[0].rows[0].id);
});

test("filters live behind one button and write to the URL", () => {
    setURL("/actuators");
    const view = render(<ActuatorsPage />);
    expect(view.queryByRole("dialog", { name: "Filter" })).toBeNull();
    openFilter(view);
    choose(view, "Price", /under \$100/);
    const cheap = ACTUATORS.filter(a => a.price_usd != null && a.price_usd < 100).map(a => a.id).sort();
    expect(params().get("price")).toBe("1");
    expect(rows(view).sort()).toEqual(cheap);
    expect(view.getByRole("button", { name: "Filter, 1 on" })).toBeTruthy();
    expect(view.getByRole("button", { name: `Show ${cheap.length} parts` })).toBeTruthy();
    choose(view, "Country", /China/);
    expect(params().get("country")).toBe("China");
    choose(view, "Show specs as", "Numbers");
    choose(view, "Torque against", "Weight");
    expect(params().get("raw")).toBe("1");
    expect(params().get("vs")).toBe("weight");
    fireEvent.click(view.getByRole("button", { name: "Clear" }));
    expect(window.location.search).toBe("?vs=weight&raw=1");
    expect(rows(view)).toHaveLength(ACTUATORS.length);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(view.queryByRole("dialog", { name: "Filter" })).toBeNull();
    expect(document.activeElement).toBe(view.getByRole("button", { name: "Filter" }));
});

test("On the line shortens the table without moving the line", () => {
    setURL("/actuators?line=1");
    const view = render(<ActuatorsPage />);
    expect(rows(view)).toEqual(bestLine(ACTUATORS, axisOf("price")).map(a => a.id));
});

test("a search shortens the table without moving the line, and says so when nothing is left", () => {
    setURL("/actuators");
    const plain = render(<ActuatorsPage />).getByRole("heading", { level: 2, name: /nothing beats/ }).textContent;
    cleanup();
    setURL(`/actuators?q=${encodeURIComponent(ACTUATORS[0].name)}`);
    const view = render(<ActuatorsPage />);
    expect((view.getByRole("searchbox") as HTMLInputElement).value).toBe(ACTUATORS[0].name);
    expect(rows(view)).toContain(ids[0]);
    expect(rows(view).length).toBeLessThan(ACTUATORS.length);
    expect(view.getByRole("heading", { level: 2, name: /nothing beats/ }).textContent).toBe(plain);
    act(() => {
        setURL("/actuators?q=zzzz-no-such-part");
        window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(view.getByText(/^Nothing matches\. Clear/)).toBeTruthy();
});

test("a header sorts the useful way round, then flips, then resets", () => {
    setURL("/actuators");
    const view = render(<ActuatorsPage />);
    const start = rows(view);
    const weight = () => view.getByRole("columnheader", { name: /^Weight/ });
    const press = () => fireEvent.click(within(weight()).getByRole("button"));
    press();
    expect(weight().getAttribute("aria-sort")).toBe("ascending");
    const lightest = Math.min(...ACTUATORS.flatMap(a => a.weight_g ?? []));
    expect(ACTUATORS.find(a => a.id === rows(view)[0])?.weight_g).toBe(lightest);
    press();
    expect(weight().getAttribute("aria-sort")).toBe("descending");
    press();
    expect(rows(view)).toEqual(start);
    expect(params().has("sort")).toBe(false);
});

test("icon levels carry their figure, and a tap uncovers it", () => {
    setURL("/actuators");
    const view = render(<ActuatorsPage />);
    const priced = ACTUATORS.find(a => a.price_usd === 498.9)!;
    const cell = [...view.container.querySelectorAll(`tr[data-id="${priced.id}"] td`)].find(td => td.textContent === "$499")!;
    expect(cell.querySelector(".tier")?.getAttribute("data-n")).toBe("3");
    fireEvent.click(cell);
    expect(cell.hasAttribute("data-open")).toBe(true);
    fireEvent.click(cell);
    expect(cell.hasAttribute("data-open")).toBe(false);
});

test("a prerendered mount starts from defaults and applies the URL after hydration", () => {
    setURL("/actuators?view=list&price=1&raw=1");
    const view = render(<ActuatorsPage prerendered />);
    expect(view.container.querySelector("#table[data-raw]")).not.toBeNull();
    expect(rows(view).length).toBeLessThan(ACTUATORS.length);
});

test("restores the shared validated compare selection without measurement or URL writes", () => {
    setURL(`/actuators?compare=${ids.slice(0, 2).join(",")}&sel=${ids[0]}#table`);
    const original = window.location.href;
    const events: unknown[] = [];
    const listener = (e: Event) => events.push((e as CustomEvent).detail);
    const push = spyOn(window.history, "pushState");
    const replace = spyOn(window.history, "replaceState");
    window.addEventListener("actuatorlist:compare", listener);
    try {
        const view = render(<StrictMode><ActuatorsPage /></StrictMode>);
        expect(checkedIds()).toEqual(ids.slice(0, 2).sort());
        expect(view.getByRole("link", { name: "Compare selected actuators" })).toBeTruthy();
        expect(view.container.querySelector(".drawer")).not.toBeNull();
        expect(window.location.href).toBe(original);
        expect(events).toEqual([]);
        expect(push).not.toHaveBeenCalled();
        expect(replace).not.toHaveBeenCalled();
    } finally {
        window.removeEventListener("actuatorlist:compare", listener);
        push.mockRestore(); replace.mockRestore();
    }
});

test("picks and unpicks write comparison URLs preserving filters, detail selection and hash", () => {
    setURL(`/actuators?sort=price_usd&dir=asc&sel=${ids[0]}&extra=keep#table`);
    const view = render(<ActuatorsPage />);
    const pick = (id: string) => fireEvent.click(view.getByRole("checkbox", { name: `Compare ${ACTUATORS.find(a => a.id === id)!.name}` }));
    pick(ids[0]);
    expect(params().get("compare")).toBe(ids[0]);
    pick(ids[1]);
    expect(params().get("compare")).toBe(ids.slice(0, 2).sort().join(","));
    expect(params().get("sel")).toBe(ids[0]);
    expect(params().get("sort")).toBe("price_usd");
    expect(params().get("dir")).toBe("asc");
    expect(params().get("extra")).toBe("keep");
    expect(window.location.hash).toBe("#table");
    pick(ids[0]);
    expect(params().get("compare")).toBe(ids[1]);
    fireEvent.click(view.getByRole("button", { name: "Clear" }));
    expect(params().has("compare")).toBe(false);
    expect(params().get("sel")).toBe(ids[0]);
    expect(window.location.hash).toBe("#table");
});

test("filter and drawer actions retain comparison state in their URL writes", () => {
    setURL(`/actuators?compare=${ids.slice(0, 2).join(",")}#table`);
    const view = render(<ActuatorsPage />);
    openFilter(view);
    choose(view, "Type", "Smart Servo");
    expect(params().get("cat")).toBe("smart_servo");
    expect(params().get("compare")).toBe(ids.slice(0, 2).join(","));
    fireEvent.click(within(view.getByRole("dialog", { name: "Filter" })).getByRole("button", { name: "Clear" }));
    fireEvent.click(view.container.querySelector(`tr[data-id="${ids[0]}"] .ac-part a`)!);
    expect(params().get("sel")).toBe(ids[0]);
    expect(params().get("compare")).toBe(ids.slice(0, 2).join(","));
    expect(checkedIds()).toEqual(ids.slice(0, 2).sort());
    expect(window.location.hash).toBe("#table");
});

test("popstate restores filters, detail and comparison without history writes or measurement", () => {
    setURL(`/actuators?compare=${ids.slice(0, 2).join(",")}`);
    const view = render(<StrictMode><ActuatorsPage /></StrictMode>);
    const push = spyOn(window.history, "pushState");
    const replace = spyOn(window.history, "replaceState");
    const events: unknown[] = [];
    const listener = (e: Event) => events.push((e as CustomEvent).detail);
    window.addEventListener("actuatorlist:compare", listener);
    try {
        // Happy DOM does not emulate native history traversal: deliver the same
        // URL/popstate boundary that browser back and forward provide.
        act(() => {
            setURL(`/actuators?compare=${ids[2]}&q=${encodeURIComponent(ACTUATORS[2].name)}&sel=${ids[2]}#table`);
            window.dispatchEvent(new PopStateEvent("popstate"));
        });
        expect(checkedIds()).toEqual([ids[2]]);
        expect((view.getByPlaceholderText("Find a part or maker") as HTMLInputElement).value).toBe(ACTUATORS[2].name);
        expect(view.container.querySelector(".drawer")).not.toBeNull();
        expect(view.queryByRole("link", { name: "Compare selected actuators" })).toBeNull();
        const target = window.location.href;
        act(() => window.dispatchEvent(new PopStateEvent("popstate")));
        expect(window.location.href).toBe(target);
        act(() => {
            setURL(`/actuators?compare=${ids.slice(0, 2).join(",")}`);
            window.dispatchEvent(new PopStateEvent("popstate"));
        });
        expect(checkedIds()).toEqual(ids.slice(0, 2).sort());
        expect(push).not.toHaveBeenCalled();
        expect(replace).not.toHaveBeenCalled();
        expect(events).toEqual([]);
    } finally {
        window.removeEventListener("actuatorlist:compare", listener);
        push.mockRestore(); replace.mockRestore();
    }
});

// Regression coverage for the shared validator.
for (const query of [
    `compare=unknown-product`,
    `compare=${ids[0]},${ids[0]}`,
    `compare=${ids.join(",")}`,
    `compare=${ids[0]}&compare=${ids[1]}`,
    "compare=",
]) {
    test(`rejects malformed shared selection: ${query}`, () => {
        setURL(`/actuators?${query}`);
        const view = render(<ActuatorsPage />);
        expect(checkedIds()).toEqual([]);
        expect(tray(view)).toBeNull();
    });
}

test("four-selection limit and tray removals keep the same URL-backed selection", () => {
    setURL(`/actuators?compare=${ids.slice(0, 4).join(",")}&sel=${ids[0]}#table`);
    const view = render(<ActuatorsPage />);
    const original = window.location.href;
    fireEvent.click(view.getByRole("checkbox", { name: `Compare ${ACTUATORS[4].name}` }));
    expect(window.location.href).toBe(original);
    expect(checkedIds()).toEqual(ids.slice(0, 4).sort());
    fireEvent.click(view.getByRole("button", { name: `Remove ${ACTUATORS[0].name}` }));
    expect(params().get("compare")).toBe(ids.slice(1, 4).sort().join(","));
    expect(params().get("sel")).toBe(ids[0]);
    expect(window.location.hash).toBe("#table");
    while (view.queryAllByRole("button", { name: /^Remove / }).length) {
        fireEvent.click(view.getAllByRole("button", { name: /^Remove / })[0]);
    }
    expect(params().has("compare")).toBe(false);
    expect(tray(view)).toBeNull();
});

const columns = (view: ReturnType<typeof render>) => within(view.getByRole("region", { name: "Specs of every part" })).getAllByRole("columnheader").map(h => h.textContent ?? "");

test("linear actuators get force columns, and a torque sort waits for its column", () => {
    setURL("/actuators?cat=linear_actuator&sort=peak_torque_nm");
    const view = render(<ActuatorsPage />);
    expect(columns(view).join()).toContain("Stroke");
    expect(view.container.querySelector("th[aria-sort]")).toBeNull();
    const line = bestLine(ACTUATORS.filter(a => a.category === "linear_actuator"), axisOf("price", true)).map(a => a.id);
    expect(rows(view).slice(0, line.length)).toEqual(line);
    openFilter(view);
    expect(view.getByRole("group", { name: "Force against" })).toBeTruthy();
});

test("searching for a linear part keeps the columns of the chart above", () => {
    setURL("/actuators?q=ORCA-6-48V");
    const view = render(<ActuatorsPage />);
    expect(rows(view)).toEqual(["iris-dynamics-orca-6-48v"]);
    expect(columns(view).join()).toContain("Peak torque");
});

test("driver boards have no chart, so no column is marked as charted", () => {
    setURL("/actuators?cat=driver_board");
    const view = render(<ActuatorsPage />);
    expect(rows(view).length).toBeGreaterThan(0);
    expect(view.container.querySelector(".ac-lit")).toBeNull();
});
