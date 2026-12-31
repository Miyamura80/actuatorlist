import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { mountApp } from "../src/startup";
import { Market } from "../src/pages/market/Market";
import { ARM_FORECASTS, ARM_RACE, ARMS, armRange, armsTotal, armShareNeeded, bottomUp, DEFAULT_HUMANOIDS, dollarTotal, DRIVER_CHARTS, FLOW_VIEWS, formatCount, HUMANOID_GROWTH, HUMANOID_POINTS, HUMANOID_SHIPMENT_CHART, HUMANOID_STOPS, humanoidRange, humanoidTotal, jointTotal, MARKET_SCOPES, MARKET_SPLITS, MIDDLE_VIEW, type RobotType, roughUsd, SOURCES } from "../../src/market";

afterEach(cleanup);

const BARS = [FLOW_VIEWS[0]!, MIDDLE_VIEW];

test("the app routes /market to the market page", async () => {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL("http://localhost:1/market");
    document.body.innerHTML = '<div id="root"></div>';
    const root = document.getElementById("root")!;
    let mounted: Awaited<ReturnType<typeof mountApp>> | undefined;
    try {
        await act(async () => {
            mounted = await mountApp(root);
        });
        expect(root.querySelector("h1")?.textContent).toBe("The actuator market for AI robotics");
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

// A section by its heading, or the fold whose row holds it.
const part = (view: ReturnType<typeof render>, id: string) => view.container.querySelector(`#${id}`)?.closest("section, details") as HTMLElement;

test("the driver sum is one closed fold below the bars, with its result on the row", () => {
    const view = render(<Market />);
    const fold = part(view, "ma-drivers") as HTMLDetailsElement;
    expect(fold.tagName).toBe("DETAILS");
    expect(fold.open).toBe(false);
    expect(fold.querySelector("summary")?.textContent).toContain(`If ${formatCount(DEFAULT_HUMANOIDS)} humanoids ship: ~${roughUsd(bottomUp(DEFAULT_HUMANOIDS).usd)} of actuators`);
    // Folds inside it hold no further folds.
    expect([...fold.querySelectorAll("details")].filter((d) => d.querySelector("details"))).toHaveLength(0);
    const bars = part(view, "ma-bars");
    expect(bars.compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bars.querySelector(".ma-switch")).toBeTruthy();
    expect(bars.closest("details")).toBeNull();
});

test("every other published forecast chart is in the fold, and every humanoid count too", () => {
    const view = render(<Market />);
    for (const c of DRIVER_CHARTS) expect(part(view, "ma-drivers").querySelector(`figure[aria-label="${c.title}"]`)).toBeTruthy();
    const text = part(view, "ma-drivers").textContent ?? "";
    for (const p of HUMANOID_POINTS) expect(text).toContain(p.humanoids.toLocaleString("en-US"));
});

test("the slider drives the sum, the spoken value and the drive chart", () => {
    const view = render(<Market />);
    const section = part(view, "ma-drivers");
    const slider = view.getByRole("slider", { name: /humanoids ship in a year/ }) as HTMLInputElement;
    const check = (n: number) => {
        const b = bottomUp(n);
        const result = section.querySelector(".ma-result")?.textContent ?? "";
        expect(result).toContain(`If ${formatCount(n)} humanoids ship in a year, they need about ${formatCount(b.actuators)} actuators`);
        expect(result).toContain(roughUsd(b.usd));
        expect(slider.getAttribute("aria-valuetext")).toContain(`${n.toLocaleString("en-US")} humanoids`);
        expect(section.querySelector(`.fk-node-hit[aria-label="Humanoids: ${roughUsd(b.usd)}"]`)).toBeTruthy();
    };
    check(DEFAULT_HUMANOIDS);
    // happy-dom never fires React's change for a range input, so call its handler.
    const props = Object.entries(slider).find(([k]) => k.startsWith("__reactProps"))?.[1] as { onChange: (e: unknown) => void };
    act(() => props.onChange({ currentTarget: { value: String(HUMANOID_STOPS.indexOf(1_000_000)) } }));
    check(1_000_000);
    fireEvent.click(view.getByRole("button", { name: /^13\.3k/ }));
    check(13_318);
});

test("one switch moves the drive chart and the bars from dollars to joints", () => {
    const view = render(<Market />);
    const drivers = part(view, "ma-drivers");
    const totals = () => [...part(view, "ma-bars").querySelectorAll(".ma-bars button > b")].map((b) => b.textContent);
    for (const b of view.getAllByRole("button", { name: "Dollars" })) expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(totals()).toEqual(BARS.map((v) => roughUsd(dollarTotal(v)!)));
    expect(drivers.querySelector(".ma-drives")?.textContent).toContain("Not priced, so left out of these dollars: mobile robots (234k joints) and quadrupeds (552k joints)");
    expect(drivers.querySelector(".fk-node-hit[aria-label^='Quadrupeds']")).toBeNull();
    fireEvent.click(within(part(view, "ma-bars")).getByRole("button", { name: "Joints" }));
    expect(totals()).toEqual(BARS.map((v) => formatCount(jointTotal(v))));
    expect(drivers.querySelector(".fk-node-hit[aria-label^='Quadrupeds']")).toBeTruthy();
});

test("a focused band shows dollars and joints", () => {
    const view = render(<Market />);
    const drives = view.container.querySelector(".ma-drives") as HTMLElement;
    fireEvent.focus(drives.querySelector('.fk-link-key[aria-label^="Humanoids to"]') as HTMLElement);
    expect(drives.querySelector(".fk-readout")?.textContent).toMatch(/^Humanoids to .+\$.+ joints$/);
});

test("2025 and 2030 at the middle forecasts are stacked bars on one scale, in dollars and in joints", () => {
    const view = render(<Market />);
    const section = part(view, "ma-bars");
    const check = (value: (v: (typeof FLOW_VIEWS)[number], r: RobotType) => number | null) => {
        const bars = [...section.querySelectorAll(".ma-bars button:not(.ma-whisker)")];
        expect(bars).toHaveLength(BARS.length);
        const rates = BARS.flatMap((v, i) =>
            [...bars[i]!.querySelectorAll<HTMLElement>(".ma-seg")].map((s) => Number.parseFloat(s.style.height) / value(v, s.dataset.robot as RobotType)!),
        );
        for (const r of rates) expect(r / rates[0]!).toBeCloseTo(1, 5);
        // Every robot with an amount is drawn, robot arms at the bottom.
        for (const [i, v] of BARS.entries()) {
            const drawn = [...bars[i]!.querySelectorAll<HTMLElement>(".ma-seg")].map((s) => s.dataset.robot as RobotType);
            expect([...drawn].sort()).toEqual(v.inputs.map((r) => r.robot).filter((r) => value(v, r)).sort());
            expect(drawn.slice(-ARMS.length)).toEqual([...ARMS]);
        }
    };
    check(dollarTotal);
    fireEvent.click(within(section).getByRole("button", { name: "Joints" }));
    check(jointTotal);
});

test("the lead sets robot arms against humanoids, in the chosen metric", () => {
    const view = render(<Market />);
    const section = part(view, "ma-bars");
    const today = FLOW_VIEWS[0]!;
    const lead = () => section.querySelector(".ma-lead")?.textContent;
    expect(lead()).toContain(`Robot arms take ${roughUsd(armsTotal(today, "usd"))} of actuators today, humanoids ${roughUsd(humanoidTotal(today, "usd"))}.`);
    expect(lead()).toContain("forecasts put arms at $5.5B to $6.8B and humanoids at $1.2B to $10B.");
    fireEvent.click(within(section).getByRole("button", { name: "Joints" }));
    expect(lead()).toContain(`${formatCount(armsTotal(today, "joints"))} joints today`);
    expect(lead()).toContain("arms at 3.89M to 4.84M and humanoids at 3.33M to 29.4M.");
});

test("each error bar runs from the lowest to the highest forecast, and names its forecasters", () => {
    const view = render(<Market />);
    const section = part(view, "ma-bars");
    const px = (e: HTMLElement, name: string) => Number.parseFloat(e.style.getPropertyValue(name));
    const top = (r: RobotType[]) => [...section.querySelectorAll<HTMLElement>(".ma-bars-later .ma-seg")].filter((s) => r.includes(s.dataset.robot as RobotType)).reduce((n, s) => n + Number.parseFloat(s.style.height), 0);
    for (const metric of ["usd", "joints"] as const) {
        fireEvent.click(within(section).getByRole("button", { name: metric === "usd" ? "Dollars" : "Joints" }));
        for (const [label, points, base, own] of [
            ["Robot arms", armRange(metric), 0, top([...ARMS])],
            ["Humanoids", humanoidRange(metric), top(["quadruped", ...ARMS]), top(["humanoid"])],
        ] as const) {
            const bar = section.querySelector<HTMLElement>(`.ma-whisker[aria-label^="${label}"]`)!;
            const middle = points[Math.floor((points.length - 1) / 2)]!.amount;
            // The middle dot lands on the end of the drawn segment.
            const scale = own / middle;
            expect(px(bar, "--from")).toBeCloseTo(base + points[0]!.amount * scale, 1);
            expect(px(bar, "--span")).toBeCloseTo((points.at(-1)!.amount - points[0]!.amount) * scale, 1);
            expect(bar.querySelectorAll("i")).toHaveLength(points.length);
            fireEvent.click(bar);
            expect(bar.getAttribute("aria-pressed")).toBe("true");
            const rows = [...section.querySelectorAll(".ma-who li")];
            expect(rows.map((r) => r.querySelector("span")?.textContent)).toEqual(points.map((p) => p.publisher));
            for (const r of rows) expect(r.querySelector(".ma-refs a")).toBeTruthy();
        }
    }
    fireEvent.click(section.querySelector('.ma-whisker[aria-label^="Robot arms"]')!);
    expect(section.querySelector(".ma-who")?.textContent).toContain("806k robots, 2029");
    expect(ARM_FORECASTS.map((f) => f.publisher)).toEqual(["ABI Research", "Interact Analysis", "IFR"]);
});

test("the AI share slider moves the arms past the forecasts, and is marked as a what-if", () => {
    const view = render(<Market />);
    const race = view.container.querySelector(".ma-race") as HTMLElement;
    expect(race.querySelector(".ma-head")?.textContent).toContain("What if");
    expect(race.querySelector(".info-tip-text")?.textContent).toContain("not a forecast");
    const slider = view.getByRole("slider", { name: /robot arms running AI/ });
    const set = (share: number) => {
        const props = Object.entries(slider).find(([k]) => k.startsWith("__reactProps"))?.[1] as { onChange: (e: unknown) => void };
        act(() => props.onChange({ currentTarget: { value: String(share) } }));
    };
    const passed = () => race.querySelectorAll(".is-passed").length;
    set(0);
    expect(passed()).toBe(0);
    // The share a row names is enough, and one point less is not.
    const rows = [...race.querySelectorAll("li")].slice(1);
    for (const [i, v] of ARM_RACE.entries()) {
        const named = rows[i]!.textContent?.match(/arms pass at (\d+)%/)?.[1];
        expect(named !== undefined).toBe(armShareNeeded(v, "usd") < 1);
        if (named === undefined) continue;
        set(Number(named));
        expect(passed()).toBe(i + 1);
        set(Number(named) - 1);
        expect(passed()).toBe(i);
    }
    set(100);
    expect(passed()).toBe(3);
    expect(slider.getAttribute("aria-valuetext")).toContain("ahead of 3 of 5 humanoid forecasts");
    // Dollars flatter arms, so the reason stands next to them.
    expect(race.textContent).toContain("Dollars favor arms");
});

test("the key reads out the picked bar, and says what has no price or forecast", () => {
    const view = render(<Market />);
    const key = part(view, "ma-bars").querySelector(".ma-key") as HTMLElement;
    const names = [...key.querySelectorAll("th")].map((t) => [...t.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)?.textContent);
    expect(names).toEqual(["Humanoids", "Quadrupeds", "Transport robots", "Robot arms", "Cobots", "Other factory arms"]);
    expect(key.querySelector("caption")?.textContent).toBe("2030 projected, middle forecasts");
    fireEvent.focus(view.getByRole("button", { name: /^2025, shipped/ }));
    expect(key.querySelector("caption")?.textContent).toBe("2025, shipped");
    const row = (i: number) => key.querySelectorAll("tr")[i]?.textContent;
    expect(row(1)).toContain("46k robots");
    expect(row(1)).toContain("not priced");
    fireEvent.focus(view.getByRole("button", { name: /^2030 projected, middle forecasts/ }));
    expect(key.querySelector("caption")?.textContent).toBe("2030 projected, middle forecasts");
    expect(row(0)).toContain("750k robots");
    expect(row(0)).toContain("$1.2B to $10B");
    expect(row(3)).toContain("$5.5B to $6.8B");
    expect(row(2)).toContain("no forecast");
    expect(part(view, "ma-bars").querySelector(".info-tip-text")?.textContent).toContain("no published count of robot arms that run AI");
});

test("humanoid shipments and their growth are open on the page, counted apart from projected", () => {
    const view = render(<Market />);
    const section = part(view, "ma-shipments");
    expect(section.closest("details")).toBeNull();
    expect(section.querySelector(`figure[aria-label="${HUMANOID_SHIPMENT_CHART.title}"]`)).toBeTruthy();
    expect(section.querySelector(".ma-lead")?.textContent).toContain("3.7x in a year: 5.1k shipped in the first half of 2025, 19.1k in the first half of 2026.");
    const steps = [...section.querySelectorAll(".ma-growth li")];
    expect(steps).toHaveLength(HUMANOID_GROWTH.length);
    for (const [i, g] of HUMANOID_GROWTH.entries()) {
        expect(steps[i]!.querySelector(".pj-fill")?.classList.contains("is-projected")).toBe(g.projected);
        expect(steps[i]!.textContent).toContain(g.publisher);
        expect(steps[i]!.querySelector(".ma-refs a")).toBeTruthy();
    }
    expect(section.querySelector(".ma-lead")?.textContent).toContain("Quadrupeds grew 1.8x, from 14.8k to 26k.");
    expect(section.querySelector(".ma-growth")?.textContent).toContain("2.3k to 13.3k, Omdia");
});

test("the factory robot treemaps draw every tile and tag ours", () => {
    const view = render(<Market />);
    const splits = view.container.querySelectorAll(".ma-split");
    expect(splits).toHaveLength(MARKET_SPLITS.length);
    for (const [i, s] of MARKET_SPLITS.entries()) expect(splits[i]!.querySelectorAll(".su-tile")).toHaveLength(s.tiles.length);
    expect(splits[0]!.querySelector(".ma-note")?.textContent).toContain("our estimate Rest of Asia, Rest of Americas, Elsewhere.");
});

test("the 2030 bar is marked and named as projected, and 2025 is not", () => {
    const view = render(<Market />);
    const bars = [...part(view, "ma-bars").querySelectorAll(".ma-bars button:not(.ma-whisker)")];
    expect(bars.map((b) => b.classList.contains("is-projected"))).toEqual(BARS.map((v) => v.projected));
    expect(bars.map((b) => b.getAttribute("aria-label")?.includes("projected"))).toEqual(BARS.map((v) => v.projected));
    expect([...part(view, "ma-bars").querySelectorAll(".ma-bars h3")].map((h) => h.textContent)).toEqual(["2025", "2030 Projected"]);
});

test("the driver sum reads as a what-if, except at the count that shipped", () => {
    const view = render(<Market />);
    const section = part(view, "ma-drivers");
    const bars = () => [...section.querySelectorAll(".ma-chain-bar i")].map((i) => i.classList.contains("is-projected"));
    expect(bars()).toEqual([true, false]);
    for (const b of section.querySelectorAll(".ma-presets button")) expect(b.textContent?.includes("projected")).toBe(!b.textContent?.includes("2025"));
    fireEvent.click(view.getByRole("button", { name: /^13\.3k/ }));
    expect(bars()).toEqual([false, false]);
    expect(section.querySelector(".ma-drives")?.classList.contains("pj-zone")).toBe(false);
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
    for (const id of ["ma-drivers", "ma-bars"]) expect(part(view, id).querySelectorAll(".ma-head .mk-own")).toHaveLength(1);
    // The closed row says "~", so it reads as rough before the tag shows.
    expect(part(view, "ma-drivers").querySelector("summary")?.textContent).toContain("~");
});
