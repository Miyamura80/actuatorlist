import { describe, expect, test } from "bun:test";
import {
    OPTION_NOT_RECORDED,
    type PricePoint,
    changeOver,
    changeSinceFirst,
    comparable,
    dollars,
    monthYear,
    percent,
    priceBoard,
    typeFinding,
    typeIndex,
    verdictText,
    whyNoChange,
} from "@/prices";
import { pageOf } from "@/prices/page-of";
import { sourceOf } from "@/trends";

const point = (
    date: string,
    priceUsd: number,
    more: Partial<PricePoint> = {},
): PricePoint => ({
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
const recent = (price: number, more: Partial<PricePoint> = {}) => [
    point("2026-11-10", price, more),
    point("2026-12-10", price, more),
];

describe("a price change is claimed only between comparable readings", () => {
    test("same page, two readings of each price, a year apart", () => {
        const c = changeSinceFirst([...old, ...recent(80)], NOW);
        expect(c?.change).toBeCloseTo(-0.2);
        expect([c?.from.date, c?.to.date]).toEqual(["2025-01-10", "2026-12-10"]);
    });
    test("another page, currency, torque or variant starts a new series", () => {
        for (const more of [
            { url: "https://other.example/x" },
            { currency: "EUR" },
            { torqueNm: 2 },
            { variant: "Version 2" },
        ])
            expect(changeSinceFirst([...old, ...recent(80, more)], NOW)).toBeNull();
    });
    test("a renamed variant at the same price, or an archived copy of the page, does not", () => {
        expect(
            changeSinceFirst([...old, ...recent(100, { variant: "Version 2" })], NOW)
                ?.change,
        ).toBe(0);
        expect(
            pageOf("https://web.archive.org/web/2025/http://www.shop.example:80/x?a=1"),
        ).toBe(pageOf("https://shop.example/x"));
    });
    test("a shop with several prices for one product cannot show a move without a variant", () => {
        const points = [...old, ...recent(80)];
        expect(comparable(points, new Set(["shop.example"]))).toHaveLength(2);
        expect(comparable(points, new Set())).toHaveLength(4);
    });
    test("a reading of another option ends the series, even at the same price", () => {
        const other = point("2026-01-10", 80, { otherOption: true });
        const points = [...old, other, ...recent(100, { variant: "With driver" })];
        expect(comparable(points).map((p) => p.date)).toEqual([
            "2026-11-10",
            "2026-12-10",
        ]);
        expect(changeSinceFirst(points, NOW)).toBeNull();
    });
    test("one-day sales, catalog figures and short histories are not moves", () => {
        expect(
            changeSinceFirst([...old, ...recent(100), point("2026-12-20", 80)], NOW),
        ).toBeNull();
        expect(
            changeSinceFirst(
                [...old, ...recent(100), point("2026-12-20", 80, { method: "manual" })],
                NOW,
            ),
        ).toBeNull();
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

test("shops whose readings do not name the option are documented and never move", () => {
    for (const { why, source } of Object.values(OPTION_NOT_RECORDED)) {
        expect(why.length).toBeGreaterThan(20);
        expect(sourceOf(source).url).toContain("web.archive.org");
    }
    const { up, down, known } = priceBoard().verdict;
    expect([...up, ...down].filter((id) => /^(robstride|cubemars)/.test(id))).toEqual(
        [],
    );
    expect(known).toBe(priceBoard().rows.filter((r) => r.all).length);
    for (const id of ["ak60-6", "ak10-9", "ak80-9", "ak70-10", "ak80-6"])
        expect(whyNoChange(`cubemars-${id}`)).toBe(
            OPTION_NOT_RECORDED["cubemars.com"]?.why as string,
        );
});

test("a type's line averages only actuators priced in both months, and needs two", () => {
    const a = [point("2024-01-10", 100), point("2026-12-10", 100)];
    const b = [
        point("2025-01-10", 100),
        point("2025-06-10", 121),
        point("2026-12-10", 121),
    ];
    const index = typeIndex([a, b], NOW);
    expect(index[0]?.v).toBe(100);
    expect(index[0]?.t).toBeGreaterThan(2025);
    expect(index.at(-1)?.v).toBeCloseTo(110);
    expect(typeIndex([a], NOW)).toEqual([]);
    for (const t of priceBoard().types)
        if (t.change !== null) expect(t.moved.length).toBeGreaterThan(1);
});

test("the headline follows the data", () => {
    const VERDICT = priceBoard().verdict;
    expect(verdictText(VERDICT).rest).toContain(`Of ${VERDICT.known} actuators`);
    const up = ["dynamixel-xm430-w350-t", "dynamixel-xl330-m288-t"];
    expect(verdictText({ known: 3, up, down: [], same: ["a"] })).toEqual({
        lead: "Most prices went up.",
        rest: "Of 3 actuators with a year or more of prices, one cost the same, two cost more, all from Robotis, and none cost less.",
    });
    expect(verdictText({ known: 4, up, down: ["a", "b"], same: [] }).lead).toBe(
        "Prices moved both ways.",
    );
    expect(verdictText({ known: 2, up: [], down: ["a", "b"], same: [] }).lead).toBe(
        "All prices went down.",
    );
    expect(verdictText({ known: 1, up: [], down: ["a"], same: [] }).lead).toBe(
        "Only one price can be compared so far.",
    );
    expect(verdictText({ known: 0, up: [], down: [], same: [] }).rest).toBe("");
});

test("a type's finding covers its own list", () => {
    for (const t of priceBoard().types) {
        const f = typeFinding(t);
        const known = t.rows.filter((r) => r.all).length;
        if (known === 0) expect(f.lead).toStartWith("Too early to say");
        else expect(f.rest).toContain(`Of ${known} actuator`);
        if (t.change !== null) expect(f.lead).toContain(percent(t.change));
    }
});

test("figures read plainly", () => {
    expect([dollars(27.49), dollars(20), dollars(3541.89)]).toEqual([
        "$27.49",
        "$20",
        "$3,542",
    ]);
    expect([percent(0.004), percent(-0.231)]).toEqual(["<1%", "23%"]);
    expect(monthYear("2025-07-15")).toBe("Jul 2025");
});
