// The numbers of one page load, their medians, and the before/after table of
// scripts/profile-pages.ts.

export interface Load {
    transferKB: number;
    jsKB: number;
    largestJs: string;
    fcp: number;
    lcp: number;
    cls: number;
    tbt: number;
    longest: number;
    scriptMs: number;
    // 0 when the page has no React.
    reactMs: number;
}

export type Row = { device: string; path: string } & Load;

export interface Report {
    runs: number;
    // Script URLs left out of the load (--block).
    block: string;
    pages: Row[];
}

export function median(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length / 2;
    if (!sorted.length) return 0;
    return sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function medians(loads: Load[]): Load {
    const of = (k: Exclude<keyof Load, "largestJs">) => Math.round(median(loads.map((l) => l[k])) * 1000) / 1000;
    return {
        transferKB: of("transferKB"),
        jsKB: of("jsKB"),
        largestJs: loads[0]?.largestJs ?? "",
        fcp: of("fcp"),
        lcp: of("lcp"),
        cls: of("cls"),
        tbt: of("tbt"),
        longest: of("longest"),
        scriptMs: of("scriptMs"),
        reactMs: of("reactMs"),
    };
}

const COLUMNS: { title: string; key: Exclude<keyof Load, "largestJs">; digits: number }[] = [
    { title: "JS KB", key: "jsKB", digits: 0 },
    { title: "first content ms", key: "fcp", digits: 0 },
    { title: "largest paint ms", key: "lcp", digits: 0 },
    { title: "layout shift", key: "cls", digits: 3 },
    { title: "blocking ms", key: "tbt", digits: 0 },
    { title: "React ready ms", key: "reactMs", digits: 0 },
];

function shown(row: Row, { key, digits }: (typeof COLUMNS)[number]): string {
    return key === "reactMs" && !row.reactMs ? "none" : row[key].toFixed(digits);
}

function grid(rows: string[][]): string {
    const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
    return rows
        .map((r) => r.map((c, i) => (i < 2 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join("  "))
        .join("\n");
}

const HEAD = ["device", "page", ...COLUMNS.map((c) => c.title)];

export function resultTable(pages: Row[]): string {
    return grid([HEAD, ...pages.map((r) => [r.device, r.path, ...COLUMNS.map((c) => shown(r, c))])]);
}

// "old > new" in each cell. Lower is better in every column.
export function compareTable(before: Report, after: Report): string {
    if (before.block !== after.block)
        throw new Error(`not comparable: --block was "${before.block}" before and "${after.block}" after`);
    const id = (r: Row) => `${r.device} ${r.path}`;
    const old = new Map(before.pages.map((r) => [id(r), r]));
    const both = after.pages.filter((r) => old.has(id(r)));
    if (!both.length) throw new Error("the two files have no page in common");
    const rows = both.map((now) => {
        const was = old.get(id(now)) as Row;
        return [
            now.device,
            now.path,
            ...COLUMNS.map((c) => {
                const [a, b] = [shown(was, c), shown(now, c)];
                return a === b ? a : `${a} > ${b}`;
            }),
        ];
    });
    const shared = new Set(both.map(id));
    const single = [...before.pages, ...after.pages].map(id).filter((k) => !shared.has(k));
    return grid([HEAD, ...rows]) + (single.length ? `\n\nIn one file only: ${single.join(", ")}` : "");
}
