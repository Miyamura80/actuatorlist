import { expect, test } from "bun:test";
import {
    type SpanRow,
    byComponent,
    byRoute,
    percentile,
} from "../../scripts/profile/stats";

const row = (id: string, parent: string | null, name: string, ms: number): SpanRow => ({
    id,
    parent,
    name,
    start: 0,
    ms,
});

const SPANS = [
    row("a", null, "GET /", 10),
    row("b", "a", "html.render", 8),
    row("c", "b", "html.rewrite", 2),
];

test("a component's time leaves out the spans inside it, and shares add up", () => {
    const rows = byComponent(SPANS);
    const ms = Object.fromEntries(rows.map((r) => [r.name, r.p50]));
    expect(ms).toEqual({ "request pipeline": 2, "html.render": 6, "html.rewrite": 2 });
    expect(rows.reduce((n, r) => n + r.share, 0)).toBeCloseTo(100);
});

test("routes use the whole request", () => {
    expect(byRoute(SPANS)).toEqual([
        { name: "GET /", calls: 1, p50: 10, p95: 10, share: 100 },
    ]);
});

test("percentile picks a measured value", () => {
    expect(percentile([5, 1, 3], 50)).toBe(3);
    expect(percentile([5, 1, 3], 95)).toBe(5);
    expect(percentile([], 50)).toBe(0);
});
