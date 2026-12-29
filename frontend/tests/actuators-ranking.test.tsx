import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { gearboxOnlyIds, isRankable } from "../../src/catalog/evidence";
import { COLUMN_MAP, tierOf } from "../src/lib/columns";
import { ACTUATORS } from "../src/lib/data";
import { AXES, bestLine, plottable } from "../src/pages/actuators/axes";
import { sortValue, stateFromQuery } from "../src/pages/actuators/catalog-state";
import { layoutChart } from "../src/pages/actuators/chart-layout";
import { FACETS } from "../src/pages/actuators/facets";
import { LineChart } from "../src/pages/actuators/LineChart";

afterEach(cleanup);
const part = (id: string) => ACTUATORS.find((a) => a.id === id)!;

test("the line ranks only rankable parts, and the rest stay on the chart", () => {
    for (const axis of AXES) {
        const line = bestLine(ACTUATORS, axis);
        expect(line.every(isRankable)).toBe(true);
        const { dots } = layoutChart(ACTUATORS, ACTUATORS, line, axis, 1200);
        expect(dots.length + line.length).toBe(plottable(ACTUATORS, axis).length);
    }
    const weight = layoutChart(ACTUATORS, ACTUATORS, bestLine(ACTUATORS, AXES[0]), AXES[0], 1200);
    expect(weight.dots.some(({ a }) => gearboxOnlyIds.has(a.id))).toBe(true);
});

test("no dot covers another, and no beaten part looks unbeaten", () => {
    // Filtering leaves a different line, so check that too.
    const heavy = ACTUATORS.filter((a) => (a.weight_g ?? 0) >= 800);
    for (const axis of AXES)
        for (const [width, shown] of [340, 1200].flatMap((w) => [ACTUATORS, heavy].map((s) => [w, s] as const))) {
            const best = bestLine(shown, axis);
            const chart = layoutChart(ACTUATORS, shown, best, axis, width);
            const line = best.map(chart.place);
            for (const [i, d] of chart.dots.entries()) {
                for (const o of chart.dots.slice(i + 1))
                    expect(Math.max(Math.abs(d.x - o.x), Math.abs(d.y - o.y))).toBeGreaterThan(chart.dot / 2 + 1);
                const at = chart.place(d.a);
                expect(d.at).toEqual(at);
                expect(Math.hypot(d.x - at.x, d.y - at.y)).toBeLessThan(chart.dot);
                const covered = (p: { x: number; y: number }) => line.some((l) => l.y <= p.y && (axis.column.higherIsBetter ? l.x >= p.x : l.x <= p.x));
                if (covered(at)) expect(covered(d)).toBe(true);
            }
        }
});

test("a dot is a tab stop only when the table has no row for it", () => {
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 1200 });
    try {
        const axis = AXES[1];
        const line = bestLine(ACTUATORS, axis);
        const chart = (listed: typeof line) => <LineChart axis={axis} shown={ACTUATORS} line={line} listed={new Set(listed)} faded={() => false} hot={null} onHot={() => {}} onOpen={() => {}} />;
        const { container, rerender } = render(chart(ACTUATORS));
        const stops = () => [...container.querySelectorAll<HTMLElement>(".ac-dot")].map((d) => d.getAttribute("tabindex"));
        expect(stops().length).toBeGreaterThan(0);
        expect(stops().every((t) => t === "-1")).toBe(true);
        rerender(chart(line));
        expect(stops().every((t) => t === null)).toBe(true);
    } finally {
        if (width) Object.defineProperty(HTMLElement.prototype, "clientWidth", width);
        else Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
    }
});

test("a price is levelled as it is shown", () => {
    const at = (price_usd: number) => tierOf(COLUMN_MAP.price_usd, { ...ACTUATORS[0], price_usd });
    expect(at(249.99)).toBe(3);
    expect(at(249.4)).toBe(2);
});

test("old links that left out the default sort keep it", () => {
    expect(stateFromQuery("view=list&dir=asc").sort).toEqual({ key: "torque_density_nm_per_kg", dir: "asc" });
    expect(stateFromQuery("").sort).toBeNull();
});

test("placeholder values count as not published", () => {
    const reducer = part("leaderdrive-lcs");
    expect(sortValue("backdrivable")(reducer)).toBeNull();
    expect(COLUMN_MAP.backlash_arcmin.value(reducer)).toBeNull();
    expect(FACETS.find((f) => f.key === "backdrivable")!.values({ ...reducer, backdrivable: true })).toEqual([]);
});
