import { describe, expect, test } from "bun:test";
import { ACTUATORS, getActuator } from "@/catalog";
import {
    OPTION_NOT_RECORDED,
    type PricePoint,
    TYPE_NAME,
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
    more: Partial<Omit<PricePoint, "otherOption">> = {},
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
const recent = (price: number, more: Partial<Omit<PricePoint, "otherOption">> = {}) => [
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
        const other: PricePoint = {
            ...point("2026-01-10", 80),
            otherOption: true,
            note: "The price of the motor alone.",
        };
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
        rest: "Of 3 actuators with a year or more of prices, one cost the same, and two cost more, all from Robotis.",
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
    expect(verdictText({ known: 1, up: [], down: ["a"], same: [] }).rest).toBe(
        "It costs less than at its first price.",
    );
    expect(verdictText({ known: 0, up: [], down: [], same: [] }).rest).toBe("");
});

test("an unchanged group that is the largest leads, and empty groups are left out", () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => `x${i}`);
    const say = (same: number, up: number, down: number) =>
        verdictText({
            known: same + up + down,
            same: ids(same),
            up: ids(up),
            down: ids(down),
        });
    expect(say(9, 4, 3).lead).toBe("Most prices have not moved.");
    expect(say(8, 5, 3).lead).toBe("Half of the prices have not moved.");
    expect(say(4, 3, 3).lead).toBe("The largest group of prices has not moved.");
    expect(say(3, 3, 2).lead).toBe("Prices moved both ways.");
    expect(say(3, 0, 0).lead).toBe("No price has moved.");
    expect(say(2, 0, 1).rest).toEndWith("two cost the same and one cost less.");
    expect(say(0, 0, 2).rest).toEndWith("all cost less.");
    for (let n = 2; n < 40; n++)
        expect(say(n % 4, n % 3, (n % 5) + 2).rest).not.toContain("none");
});

test("a type with one comparable model names it in one plain sentence", () => {
    const type = priceBoard().types[0];
    const row = type?.rows[0];
    if (!type || !row) throw new Error("no type to test with");
    const say = (then: number) => {
        const from = point("2023-10-10", then);
        const to = point("2026-12-10", 100);
        const all = { from, to, change: 100 / then - 1 };
        const rows = [{ ...row, name: "Test-1", all }];
        return typeFinding({ ...type, rows, index: [], change: null });
    };
    const lead = "Only one price can be compared so far.";
    expect(say(100)).toEqual({
        lead,
        rest: "The Test-1 costs the same as in Oct 2023.",
    });
    expect(say(80)).toEqual({
        lead,
        rest: "The Test-1 costs 25% more than in Oct 2023.",
    });
    expect(say(125)).toEqual({
        lead,
        rest: "The Test-1 costs 20% less than in Oct 2023.",
    });
});

test("a type's finding covers its own list", () => {
    for (const t of priceBoard().types) {
        const f = typeFinding(t);
        const known = t.rows.filter((r) => r.all).length;
        if (known === 0) expect(f.lead).toStartWith("Too early to say");
        else if (known > 1) expect(f.rest).toContain(`Of ${known} actuators`);
        else expect(f.rest).toMatch(/^The .+ costs .+ in \w{3} \d{4}\.$/);
        expect(f.rest).not.toContain("none cost");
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

test("planetary actuators are listed by name, and only geared ones", () => {
    const planetary = priceBoard().types.filter((t) =>
        TYPE_NAME[t.category].startsWith("Planetary"),
    );
    expect(planetary.map((t) => t.category).sort()).toEqual([
        "integrated_joint",
        "qdd_proprioceptive",
    ]);
    const rows = planetary.flatMap((t) => t.rows);
    expect(rows.map((r) => r.id)).toContain("steadywin-gim8115-36");
    for (const r of rows) {
        const ratio = Number.parseFloat(getActuator(r.id)?.gear_ratio ?? "");
        expect({ id: r.id, geared: ratio > 1 }).toEqual({ id: r.id, geared: true });
    }
    // Planetary joints were once filed, and shown, as cycloidal drives.
    for (const a of ACTUATORS.filter((a) => a.category === "cycloidal_premium"))
        expect(a.notes ?? "").not.toContain("planetary reducer");
    for (const id of [
        "damiao-dm-j8009-2ec",
        "damiao-dm-j10010-2ec",
        "steadywin-gim8115-36",
    ])
        expect([id, getActuator(id)?.category]).toEqual([id, "integrated_joint"]);
});
