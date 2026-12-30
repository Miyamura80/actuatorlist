import type { PriceRecord } from "../../src/prices/types";
import { CAUSE_LABEL, type FailureCause } from "./failure";
import type { Outcome } from "./record";

// The bot PR body: what was added, what failed and why, and what needs a
// person before it goes in. Nothing is skipped silently.

export interface RunReport {
    title: string;
    date: string;
    added: PriceRecord[];
    review: {
        record: PriceRecord;
        reason: string;
        options?: { title: string; priceUsd: number }[];
    }[];
    failures: {
        actuatorId: string;
        url: string;
        cause: FailureCause;
        reason: string;
    }[];
    skipped: { actuatorId: string; reason: string }[];
}

// Puts one page's outcome in its list.
export function fileOutcome(
    report: RunReport,
    page: { actuatorId: string; url: string },
    out: Outcome,
): void {
    switch (out.kind) {
        case "point":
            report.added.push(out.record);
            return;
        case "review":
            report.review.push(out);
            return;
        case "failure":
            report.failures.push({
                actuatorId: page.actuatorId,
                url: page.url,
                cause: out.cause,
                reason: out.reason,
            });
            return;
        default:
            out satisfies never;
    }
}

const money = (r: PriceRecord) =>
    r.currency === "USD"
        ? `$${r.priceUsd.toFixed(2)}`
        : `$${r.priceUsd.toFixed(2)} (${r.originalPrice} ${r.currency} at ${r.fxRate})`;

function table(head: string[], rows: string[][]): string {
    const esc = (c: string) => c.replace(/\|/g, "\\|").replace(/\n/g, " ");
    return [
        `| ${head.join(" | ")} |`,
        `| ${head.map(() => "---").join(" | ")} |`,
        ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`),
    ].join("\n");
}

const count = (n: number, one: string, many = `${one}s`) =>
    `${n} ${n === 1 ? one : many}`;

function causeTable(failures: RunReport["failures"]): string {
    const counts = new Map<string, number>();
    for (const f of failures) {
        const cause = CAUSE_LABEL[f.cause];
        counts.set(cause, (counts.get(cause) ?? 0) + 1);
    }
    return table(
        ["Cause", "Pages"],
        [...counts].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, String(n)]),
    );
}

// Every variant of the pages with no clear match, for picking one by hand.
function variantChoices(review: RunReport["review"]): string {
    const rows = review.flatMap(({ record, options }) =>
        (options ?? []).map((o) => [
            record.actuatorId,
            // Shop text: as code, so it cannot add links or mentions here.
            `\`${o.title.replace(/`/g, "'")}\``,
            `$${o.priceUsd.toFixed(2)}`,
        ]),
    );
    if (!rows.length) return "";
    const head = ["Actuator", "Variant", "Price"];
    return `\n\n<details><summary>Variants to choose from</summary>\n\nOnce a record with its \`variant\` title is in the history, later runs match that variant by themselves.\n\n${table(head, rows)}\n\n</details>`;
}

export function renderReport(r: RunReport): string {
    const oos = r.added.filter((p) => p.outOfStock).length;
    const parts = [
        `## ${r.title} (${r.date})`,
        `${count(r.added.length, "point")} added (${oos} flagged out of stock), ${r.review.length} held for review, ${count(r.failures.length, "failure")}, ${r.skipped.length} skipped.`,
    ];
    if (r.added.length)
        parts.push(
            `### Added\n\n${table(
                ["Actuator", "Date", "Price", "Method", "Stock", "Page"],
                r.added.map((p) => [
                    p.actuatorId,
                    p.date,
                    money(p),
                    p.method,
                    p.outOfStock ? "out of stock" : "",
                    p.url,
                ]),
            )}`,
        );
    if (r.review.length)
        parts.push(
            `### Needs review (not added)\n\nCheck each against the page; add the good ones to \`data/prices/history.json\` by hand with \`method\` kept.\n\n${table(
                ["Actuator", "Date", "Price", "Reason", "Page"],
                r.review.map(({ record, reason }) => [
                    record.actuatorId,
                    record.date,
                    money(record),
                    reason,
                    record.url,
                ]),
            )}${variantChoices(r.review)}\n\n<details><summary>Records as JSON</summary>\n\n\`\`\`json\n${JSON.stringify(
                r.review.map((x) => x.record),
                null,
                4,
            )}\n\`\`\`\n\n</details>`,
        );
    if (r.failures.length)
        parts.push(
            `### Failures\n\n${causeTable(r.failures)}\n\n${table(
                ["Actuator", "Reason", "Page"],
                r.failures.map((f) => [f.actuatorId, f.reason, f.url]),
            )}`,
        );
    if (r.skipped.length)
        parts.push(
            `### Skipped (nothing to collect)\n\n${table(
                ["Actuator", "Reason"],
                r.skipped.map((s) => [s.actuatorId, s.reason]),
            )}`,
        );
    return `${parts.join("\n\n")}\n`;
}
