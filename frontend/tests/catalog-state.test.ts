// Pure logic behind /actuators: icon levels, the URL codec and filters, the
// best line, and where the chart puts things. No DOM.
import { describe, expect, test } from "bun:test";
import { COLUMN_MAP, tierOf, tierRange, withUnit } from "../src/lib/columns";
import { ACTUATORS } from "../src/lib/data";
import { AXES, axisOf, beatenBy, bestLine } from "../src/pages/actuators/axes";
import { DEFAULT_STATE, filterCount, matchesPicks, stateFromQuery, togglePick, urlFor } from "../src/pages/actuators/catalog-state";
import { layoutChart } from "../src/pages/actuators/chart-layout";
import { FACETS } from "../src/pages/actuators/facets";
import { makeActuator } from "./fixtures";

const at = (search = "", hash = "") => ({ pathname: "/actuators", search, hash });

describe("icon levels", () => {
    const price = COLUMN_MAP.price_usd;
    test("a figure on a cut belongs to the level above it", () => {
        const level = (price_usd: number | null) => tierOf(price, makeActuator({ price_usd }));
        expect([99, 100, 249, 250, 600].map(level)).toEqual([1, 2, 2, 3, 4]);
        expect(level(null)).toBeNull();
    });
    test("ranges read as money or with their unit", () => {
        expect([1, 2, 4].map((n) => tierRange(price, n))).toEqual(["under $100", "$100 to $250", "$600 and up"]);
        expect(tierRange(COLUMN_MAP.weight_g, 1)).toBe("under 100 g");
        expect(withUnit(COLUMN_MAP.weight_g, makeActuator({ weight_g: 1200 }))).toBe("1,200 g");
    });
});

describe("URL state", () => {
    test("the default state leaves the URL bare and drops the old view keys", () => {
        expect(urlFor(DEFAULT_STATE, at("?view=list&by=application"))).toBe("/actuators");
    });
    test("round-trips, keeping foreign keys and the hash", () => {
        const s = { ...stateFromQuery("?q=rob&price=1,2&cat=smart_servo&line=1&vs=speed&raw=1&sort=weight_g&dir=asc"), selected: ACTUATORS[0] };
        expect(filterCount(s)).toBe(3);
        const url = urlFor(s, at("?extra=1&compare=a", "#table"));
        expect(url).toStartWith("/actuators?extra=1&compare=a&q=rob");
        expect(url).toEndWith("#table");
        expect(stateFromQuery(url.slice(url.indexOf("?"), url.indexOf("#")))).toEqual(s);
    });
    test("unknown and prototype values are ignored", () => {
        expect(stateFromQuery("?price=9&cat=toString,nope&sort=toString&vs=constructor&sel=nope")).toEqual(DEFAULT_STATE);
    });
    test("facet keys are unique URL parameters", () => {
        expect(new Set(FACETS.map((f) => f.key)).size).toBe(FACETS.length);
    });
});

describe("filters", () => {
    const servo = makeActuator({ category: "smart_servo", price_usd: 50, comm: ["CAN FD"], control_modes: ["current", "mit"], integrated_driver: true });
    test("any value within a facet, every facet", () => {
        expect(matchesPicks(servo, { price: ["1", "4"], cat: ["smart_servo"], bus: ["CAN-FD"], control: ["T"], driver: ["1"] })).toBe(true);
        expect(matchesPicks(servo, { price: ["1"], cat: ["qdd_proprioceptive"] })).toBe(false);
    });
    test("an unpublished figure never matches a level", () => {
        expect(matchesPicks(makeActuator({ price_usd: null }), { price: ["1", "2", "3", "4"] })).toBe(false);
    });
    test("picking twice clears the facet", () => {
        const once = togglePick({}, "price", "1");
        expect(once).toEqual({ price: ["1"] });
        expect(togglePick(once, "price", "1")).toEqual({});
    });
});

describe("the best line", () => {
    const part = (id: string, price_usd: number, peak_torque_nm: number, max_speed_rpm: number) => makeActuator({ id, price_usd, peak_torque_nm, max_speed_rpm, verified: true });
    const parts = [part("cheap", 10, 5, 50), part("dear", 100, 50, 40), part("beaten", 20, 5, 30), makeActuator({ id: "unpriced", price_usd: null, peak_torque_nm: 99, verified: true })];
    test("cheaper and stronger wins; missing figures stay off", () => {
        const line = bestLine(parts, axisOf("price"));
        expect(line.map((a) => a.id)).toEqual(["cheap", "dear"]);
        expect(beatenBy(parts[2], line, axisOf("price")).map((a) => a.id)).toEqual(["cheap"]);
    });
    test("faster is better on the speed axis", () => {
        expect(bestLine(parts, axisOf("speed")).map((a) => a.id)).toEqual(["dear", "cheap"]);
    });
});

describe("chart layout", () => {
    for (const axis of AXES)
        for (const width of [328, 1184])
            test(`${axis.key} at ${width}px keeps photos on the canvas, apart, and beside their point`, () => {
                const chart = layoutChart(ACTUATORS, ACTUATORS, bestLine(ACTUATORS, axis), axis, width);
                expect(chart.heroes.length).toBeGreaterThan(1);
                for (const [i, a] of chart.heroes.entries()) {
                    expect(a.x - chart.photo / 2).toBeGreaterThanOrEqual(0);
                    expect(a.x + chart.photo / 2).toBeLessThanOrEqual(width);
                    expect(a.y - chart.photo / 2).toBeGreaterThanOrEqual(0);
                    expect(a.y + chart.photo / 2).toBeLessThanOrEqual(chart.height);
                    for (const b of chart.heroes.slice(i + 1))
                        expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), `${a.a.name} and ${b.a.name}`).toBeGreaterThan(chart.photo - 4);
                }
            });
    test("filtering never moves a part, and an empty chart still draws", () => {
        const axis = axisOf("price");
        const a = ACTUATORS.find((x) => x.price_usd && x.peak_torque_nm)!;
        const all = layoutChart(ACTUATORS, ACTUATORS, bestLine(ACTUATORS, axis), axis, 1000);
        const one = layoutChart(ACTUATORS, [a], [a], axis, 1000);
        expect(one.place(a)).toEqual(all.place(a));
        const none = layoutChart(ACTUATORS, [], [], axis, 1000);
        expect([none.line, none.area, none.heroes.length, none.dots.length]).toEqual(["", "", 0, 0]);
    });
});
