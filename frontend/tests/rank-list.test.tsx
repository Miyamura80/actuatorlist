import "./happydom";
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { RankList, rankShare } from "../src/components/RankList";

afterEach(cleanup);

const items = [100, 50, 10].map((value, i) => ({ id: `a${i}`, name: `Part ${i}`, value, display: `${value}` }));

describe("RankList", () => {
    test("bar length is proportional to the value", () => {
        expect(rankShare(50, [100, 50, 10], false)).toBe(50);
        expect(rankShare(100, [100, 50, 10], false)).toBe(100);
    });

    test("log scales space equal ratios evenly and keep the smallest on the track", () => {
        const [a, b, c] = [1, 10, 100].map((v) => rankShare(v, [1, 10, 100], true)) as [number, number, number];
        expect(b - a).toBeCloseTo(c - b);
        expect(a).toBeGreaterThan(0);
    });

    test("rows open their item, and the tail waits behind one button", () => {
        const picked: string[] = [];
        const { container, getByRole } = render(<RankList items={items} n={2} onSelect={(id) => picked.push(id)} />);
        expect(container.querySelectorAll("li")).toHaveLength(2);
        fireEvent.click(getByRole("button", { name: "Show all 3" }));
        expect(container.querySelectorAll("li")).toHaveLength(3);
        fireEvent.click(container.querySelectorAll(".rank-row")[2] as Element);
        expect(picked).toEqual(["a2"]);
    });
});
