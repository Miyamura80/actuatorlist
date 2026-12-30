import "./happydom";
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type { PricePoint } from "../../src/prices";
import { Prices } from "../src/pages/prices/Prices";
import { columns, strongest, toBudget, toPosition } from "../src/pages/prices/variations/Budget";
import { sortRows } from "../src/pages/prices/variations/PriceBoard";
import { ROWS, TYPES, VERDICT, changeOver, changeSinceFirst, comparable, movers, pageOf, typeIndex } from "../src/pages/prices/variations/calc";
import { monthYear, percent, usd } from "../src/pages/prices/variations/format";
import { verdictText } from "../src/pages/prices/variations/verdict";

afterEach(cleanup);

function setUrl(url: string) {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL(url);
}

const point = (date: string, priceUsd: number, more: Partial<PricePoint> = {}): PricePoint => ({
    actuatorId: "x",
    date,
    priceUsd,
    originalPrice: priceUsd,
    currency: "USD",
    fxRate: 1,
    url: "https://shop.example/x",
    method: "wayback",
    sources: [],
    torqueNm: 1,
    usdPerNm: priceUsd,
    ...more,
});
const NOW = 2027;
const old = [point("2025-01-10", 100), point("2025-03-10", 100)];
const recent = (price: number, more: Partial<PricePoint> = {}) => [point("2026-11-10", price, more), point("2026-12-10", price, more)];

describe("a price change is claimed only between comparable readings", () => {
    test("same page, two readings of each price, a year apart", () => {
        const c = changeSinceFirst([...old, ...recent(80)], NOW);
        expect(c?.change).toBeCloseTo(-0.2);
        expect([c?.from.date, c?.to.date]).toEqual(["2025-01-10", "2026-12-10"]);
    });
    test("another page, currency, torque or variant starts a new series", () => {
        for (const more of [{ url: "https://other.example/x" }, { currency: "EUR" }, { torqueNm: 2 }, { variant: "Version 2" }])
            expect(changeSinceFirst([...old, ...recent(80, more)], NOW)).toBeNull();
    });
    test("a renamed variant at the same price, or an archived copy of the page, does not", () => {
        expect(changeSinceFirst([...old, ...recent(100, { variant: "Version 2" })], NOW)?.change).toBe(0);
        expect(pageOf("https://web.archive.org/web/2025/https://www.Shop.example/X/")).toBe(pageOf("https://shop.example/x"));
    });
    test("a shop with several prices for one product cannot show a move without a variant", () => {
        const points = [...old, ...recent(80)];
        expect(comparable(points, new Set(["shop.example"]))).toHaveLength(2);
        expect(comparable(points, new Set())).toHaveLength(4);
    });
    test("one-day sales, catalog figures and short histories are not moves", () => {
        expect(changeSinceFirst([...old, ...recent(100), point("2026-12-20", 80)], NOW)).toBeNull();
        expect(changeSinceFirst([...old, ...recent(100), point("2026-12-20", 80, { method: "manual" })], NOW)).toBeNull();
        expect(changeSinceFirst(recent(80), NOW)).toBeNull();
        expect(changeSinceFirst([point("2026-12-10", 80)], NOW)).toBeNull();
    });
    test("a period needs a price known at its start, and a recent one at its end", () => {
        const points = [...old, point("2025-12-10", 100), ...recent(80)];
        expect(changeOver(points, 1, NOW)?.change).toBeCloseTo(-0.2);
        expect(changeOver([...old, ...recent(80)], 1, NOW)).toBeNull();
        expect(changeOver(points, 5, NOW)).toBeNull();
        expect(changeOver(old, 1, NOW)).toBeNull();
    });
});

test("RobStride's warehouse change and CubeMars's driver-board options are not movers", () => {
    for (const period of ["all", 1, 3, 5] as const) {
        const m = movers(period);
        const moved = [...m.up, ...m.down].map((x) => x.row.id);
        expect(moved.filter((id) => id.startsWith("robstride") || id.startsWith("cubemars"))).toEqual([]);
        expect(m.up.length + m.down.length + m.same.length + m.unknown.length).toBe(ROWS.length);
    }
});

test("a type's line averages only actuators priced in both months, and needs two", () => {
    const a = [point("2024-01-10", 100), point("2026-12-10", 100)];
    const b = [point("2025-01-10", 100), point("2025-06-10", 121), point("2026-12-10", 121)];
    const index = typeIndex([a, b], NOW);
    expect(index[0]?.v).toBe(100);
    expect(index[0]?.t).toBeGreaterThan(2025);
    expect(index.at(-1)?.v).toBeCloseTo(110);
    expect(typeIndex([a], NOW)).toEqual([]);
    for (const t of TYPES) if (t.change !== null) expect(t.moved.length).toBeGreaterThan(1);
});

test("the headline follows the data", () => {
    expect(verdictText().rest).toContain(`Of ${VERDICT.known} actuators`);
    const up = ["dynamixel-xm430-w350-t", "dynamixel-xl330-m288-t"];
    expect(verdictText({ known: 3, up, down: [], same: ["a"] })).toEqual({
        lead: "Most prices went up.",
        rest: "Of 3 actuators with a year or more of prices, one cost the same, two cost more, all from Robotis, and none cost less.",
    });
    expect(verdictText({ known: 4, up, down: ["a", "b"], same: [] }).lead).toBe("Prices moved both ways.");
    expect(verdictText({ known: 2, up: [], down: ["a", "b"], same: [] }).lead).toBe("All prices went down.");
    expect(verdictText({ known: 0, up: [], down: [], same: [] }).rest).toBe("");
});

test("rows without a value sort last both ways", () => {
    for (const desc of [true, false]) {
        const rows = sortRows(ROWS, "all", desc);
        const firstEmpty = rows.findIndex((r) => !r.all);
        expect(rows.slice(firstEmpty).every((r) => !r.all)).toBe(true);
        expect(firstEmpty).toBe(VERDICT.known);
    }
});

test("budget columns hold every actuator once and the slider round-trips", () => {
    expect(columns(ROWS).flatMap((c) => c.rows)).toHaveLength(ROWS.length);
    for (const v of [0, 20, 50, 250, 700, 2000]) expect(toBudget(toPosition(v))).toBe(v);
    expect(strongest(ROWS, 250)?.now.priceUsd).toBeLessThanOrEqual(250);
    expect(strongest(ROWS, 0)).toBeNull();
});

test("figures read plainly", () => {
    expect([usd(27.49), usd(20), usd(3541.89)]).toEqual(["$27.49", "$20", "$3,542"]);
    expect([percent(0.004), percent(-0.231)]).toEqual(["<1%", "23%"]);
    expect(monthYear("2025-07-15")).toBe("Jul 2025");
});

test("each design renders, opens ?actuator=<id> with every dated source, and keeps the page's own view without the parameter", async () => {
    for (const design of [1, 2, 3, 4]) {
        setUrl(`http://localhost:1/prices?design=${design}&actuator=dynamixel-xl330-m288-t`);
        const view = render(<Prices />);
        await waitFor(() => expect(view.container.querySelector("dialog")).toBeTruthy());
        const rows = view.container.querySelectorAll(".pv-sources tbody tr");
        expect(rows.length).toBeGreaterThan(20);
        expect([...rows].every((r) => r.querySelector("a[href]"))).toBe(true);
        fireEvent.click(view.container.querySelector("dialog button[aria-label='Close']") as HTMLElement);
        await waitFor(() => expect(window.location.search).toBe(`?design=${design}`));
        cleanup();
    }
    setUrl("http://localhost:1/prices?design=9");
    expect(render(<Prices />).container.querySelector(".pr-tabs")).toBeTruthy();
});
