import type { PriceRecord } from "../../src/prices/types";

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
    failures: { actuatorId: string; url: string; reason: string }[];
    skipped: { actuatorId: string; reason: string }[];
    // The run ended before every actuator was read, and who is missing.
    stopped?: { reason: string; notRead: string[] };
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

// What a failure means for the reader: wait, find another source, fix a link
// or look at the extractor. The first match wins.
const CAUSES: [RegExp, string][] = [
    [/^request not sent to/, "Unsafe address (request not sent)"],
    [
        /bot challenge|HTTP 40[13]\b|robots\.txt disallows/,
        "Refused by the site (do not work around)",
    ],
    [/HTTP 429/, "Rate limited (may pass next week)"],
    [/HTTP 404|HTTP 410/, "Dead link (fix product_url)"],
    [/no price|no offers/, "Page read, no price found"],
    [/no currency|no FX rate/, "Price found, not convertible to USD"],
];

export const causeOf = (reason: string): string =>
    CAUSES.find(([re]) => re.test(reason))?.[1] ?? "Site or network error";

function causeTable(failures: RunReport["failures"]): string {
    const counts = new Map<string, number>();
    for (const f of failures) {
        const cause = causeOf(f.reason);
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
    if (r.stopped)
        parts.push(
            `> [!WARNING]\n> **Stopped early.** ${r.stopped.reason}\n>\n> Not read, or not read to the end (${r.stopped.notRead.length}): ${r.stopped.notRead.join(", ") || "none"}`,
        );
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
