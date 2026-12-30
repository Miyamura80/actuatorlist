import { describe, expect, test } from "bun:test";
import { compareTable, type Load, median, medians, type Report, type Row } from "../scripts/page-speed";

const load = (over: Partial<Load> = {}): Load => ({
    transferKB: 700,
    jsKB: 600,
    largestJs: "index 600",
    fcp: 1000,
    lcp: 4000,
    cls: 0.61,
    tbt: 500,
    longest: 300,
    scriptMs: 800,
    reactMs: 4500,
    ...over,
});
const row = (path: string, over: Partial<Load> = {}): Row => ({ device: "phone", path, ...load(over) });
const report = (...pages: Row[]): Report => ({ runs: 3, block: "", pages });
const cells = (table: string, line: number) => table.split("\n")[line].split(/\s{2,}/);

test("median of odd, even and empty lists", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
});

test("each number takes its own median", () => {
    const m = medians([load({ fcp: 3, lcp: 10 }), load({ fcp: 1, lcp: 30 }), load({ fcp: 2, lcp: 20 })]);
    expect([m.fcp, m.lcp]).toEqual([2, 20]);
});

describe("compareTable", () => {
    test("shows old and new where a number changed", () => {
        const table = compareTable(report(row("/")), report(row("/", { jsKB: 410, cls: 0, reactMs: 3700 })));
        expect(cells(table, 1)).toEqual([
            "phone", "/", "600 > 410", "1000", "4000", "0.610 > 0.000", "500", "4500 > 3700",
        ]);
    });

    test("a page without React says so", () => {
        const table = compareTable(report(row("/index", { reactMs: 0 })), report(row("/index")));
        expect(cells(table, 1).at(-1)).toBe("none > 4500");
    });

    test("names the pages that only one file has", () => {
        const table = compareTable(report(row("/"), row("/old")), report(row("/"), row("/new")));
        expect(table).toContain("In one file only: phone /old, phone /new");
    });

    test("refuses files that cannot be compared", () => {
        expect(() => compareTable(report(row("/a")), report(row("/b")))).toThrow("no page in common");
        expect(() => compareTable(report(row("/")), { ...report(row("/")), block: "Stage-" })).toThrow("--block");
    });
});
