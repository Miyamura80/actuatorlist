// Turning spans into a table by component. A component's time is its self time
// (its span minus its child spans), so the shares add up to the whole request.

export interface SpanRow {
    id: string;
    parent: string | null;
    name: string;
    start: number;
    ms: number;
}

export interface Summary {
    name: string;
    calls: number;
    p50: number;
    p95: number;
    // Percent of all time in the group.
    share: number;
}

export function percentile(values: number[], p: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const at = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, at)] ?? 0;
}

function summarize(groups: Map<string, number[]>): Summary[] {
    const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
    const total = sum([...groups.values()].map(sum)) || 1;
    return [...groups]
        .map(([name, v]) => ({
            name,
            calls: v.length,
            p50: percentile(v, 50),
            p95: percentile(v, 95),
            share: (100 * sum(v)) / total,
        }))
        .sort((a, b) => b.share - a.share);
}

function grouped<T>(rows: T[], name: (r: T) => string, ms: (r: T) => number) {
    const groups = new Map<string, number[]>();
    for (const r of rows) {
        const list = groups.get(name(r)) ?? [];
        list.push(ms(r));
        groups.set(name(r), list);
    }
    return groups;
}

// Self time of each span name. The request's own self time is the pipeline:
// everything between the named parts.
export function byComponent(spans: SpanRow[]): Summary[] {
    const children = new Map<string, number>();
    for (const s of spans)
        if (s.parent) children.set(s.parent, (children.get(s.parent) ?? 0) + s.ms);
    return summarize(
        grouped(
            spans,
            (s) => (s.parent ? s.name : "request pipeline"),
            (s) => Math.max(0, s.ms - (children.get(s.id) ?? 0)),
        ),
    );
}

// Full duration of each request, by route.
export function byRoute(spans: SpanRow[]): Summary[] {
    return summarize(
        grouped(
            spans.filter((s) => !s.parent),
            (s) => s.name,
            (s) => s.ms,
        ),
    );
}

export function table(title: string, rows: Summary[], limit = 40): string {
    const width = Math.max(...rows.map((r) => r.name.length), 9);
    const line = (cells: string[]) =>
        cells.map((c, i) => (i === 0 ? c.padEnd(width) : c.padStart(9))).join(" ");
    return [
        "",
        title,
        line(["component", "calls", "p50 ms", "p95 ms", "share %"]),
        ...rows
            .slice(0, limit)
            .map((r) =>
                line([
                    r.name,
                    String(r.calls),
                    r.p50.toFixed(2),
                    r.p95.toFixed(2),
                    r.share.toFixed(1),
                ]),
            ),
    ].join("\n");
}
