#!/usr/bin/env bun
import { historyFor } from "../../src/prices/history";
import { pageOf } from "../../src/prices/page-of";
import {
    type Capture,
    FxCache,
    addresses,
    beforeToday,
    recordCapture,
    skipReason,
} from "./archived";
import { PoliteFetcher, RateLimited, RobotsDenied } from "./fetch";
import { mergePoints, readHistory, writeHistory } from "./history-file";
import { type RunReport, renderReport } from "./report";
import { argOf, limitArg } from "./snapshot";
import { type Target, targets } from "./targets";

// Wayback Machine back-fill: lists archived copies of each product URL (and
// its old URLs) with the CDX API, keeps at most one per --every months, and
// appends method "wayback" points with that day's FX rate. Points that need a
// person go to the review list. Each capture is checked against the known
// price nearest its date, not today's, and history.json is written after
// every actuator, so a stopped run keeps what it read.
//
// The archive asks for gentle use: one request at a time, six seconds apart,
// at most --max-requests per run, actuators in the order of --only. The run
// ends at the first sign that the archive does not want it: a 429 without
// Retry-After, its page about abusive traffic, or three requests in a row
// that get no answer. Do not retry around that; write to info@archive.org.
//
//   bun run scripts/price-snapshot/wayback.ts [--only=id,id] [--since=2018]
//       [--every=3] [--max-requests=120] [--limit=N] [--dry-run]
//       [--report=path]

export interface CdxRow {
    timestamp: string;
    original: string;
}

export function cdxUrl(pageUrl: string, since: string): string {
    const bare = pageUrl.replace(/^https?:\/\//, "");
    const q = new URLSearchParams({
        url: bare.replace(/\*$/, ""),
        ...(bare.endsWith("*") ? { matchType: "prefix" } : {}),
        output: "json",
        fl: "timestamp,original,statuscode",
        filter: "statuscode:200",
        collapse: "timestamp:6",
        from: since.replace(/-/g, ""),
    });
    return `https://web.archive.org/cdx/search/cdx?${q.toString()}`;
}

// CDX JSON: a header row, then one row per capture.
export function parseCdx(rows: string[][]): CdxRow[] {
    const [head, ...data] = rows;
    if (!head) return [];
    const ti = head.indexOf("timestamp");
    const oi = head.indexOf("original");
    return data.map((r) => ({ timestamp: r[ti] ?? "", original: r[oi] ?? "" }));
}

// Index of the span of months a YYYYMM.. timestamp falls in.
const spanAt = (ts: string, every: number) =>
    Math.floor((Number(ts.slice(0, 4)) * 12 + Number(ts.slice(4, 6)) - 1) / every);

// At most one capture per span of months (the first), oldest first, leaving
// out the spans that already hold one of the `have` timestamps.
export function sampled(
    rows: readonly CdxRow[],
    every: number,
    have: readonly string[] = [],
): CdxRow[] {
    const seen = new Set(have.map((ts) => spanAt(ts, every)));
    return [...rows]
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
        .filter((r) => {
            const m = spanAt(r.timestamp, every);
            if (seen.has(m) || Number.isNaN(m)) return false;
            seen.add(m);
            return true;
        });
}

export const archivedUrl = (r: CdxRow) =>
    `https://web.archive.org/web/${r.timestamp}/${r.original}`;
// id_ asks for the page as captured, without the Wayback toolbar.
export const rawArchivedUrl = (r: CdxRow) =>
    `https://web.archive.org/web/${r.timestamp}id_/${r.original}`;
export const captureDate = (ts: string) =>
    `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;

const REFUSAL = /abusive (bot )?traffic|suspected abus/i;
const MAX_SILENT = 3;

// Ends the whole run.
class Stop extends Error {}

const REFUSED =
    "The Internet Archive refused this run. Do not retry, and do not change the user agent or the address: write to info@archive.org.";

class Archive {
    private silent = 0;
    private readonly fetcher: PoliteFetcher;
    private readonly maxRequests: number;
    constructor(fetcher: PoliteFetcher, maxRequests: number) {
        this.fetcher = fetcher;
        this.maxRequests = maxRequests;
    }

    // One request; its status and body.
    async read(
        url: string,
        accept?: string,
    ): Promise<{ status: number; body: string }> {
        if (this.fetcher.sent >= this.maxRequests)
            throw new Stop(`The cap of ${this.maxRequests} requests was reached.`);
        try {
            const res = await this.fetcher.get(url, accept);
            const body = await res.text();
            if (!res.ok && REFUSAL.test(body))
                throw new Stop(`${REFUSED} (HTTP ${res.status})`);
            this.silent = 0;
            return { status: res.status, body };
        } catch (e) {
            if (e instanceof Stop) throw e;
            if (e instanceof RateLimited || e instanceof RobotsDenied)
                throw new Stop(`${REFUSED} (${e.message})`);
            if (++this.silent >= MAX_SILENT)
                throw new Stop(
                    `${MAX_SILENT} requests in a row got no answer (${String(e)}).`,
                );
            throw e;
        }
    }
}

type Row = CdxRow & { date: string; old: boolean };

async function captures(
    archive: Archive,
    t: Target,
    since: string,
    every: number,
): Promise<Row[]> {
    const rows: Row[] = [];
    for (const { url, old } of addresses(t)) {
        const res = await archive.read(cdxUrl(url, since), "application/json");
        if (res.status !== 200)
            throw new Error(`CDX lookup for ${url}: HTTP ${res.status}`);
        // Each address is sampled by itself, so one never stands in for another.
        const have = historyFor(t.actuatorId)
            .filter((p) => p.method === "wayback" && pageOf(p.url) === pageOf(url))
            .map((p) => p.date.replaceAll("-", ""));
        const found = parseCdx(JSON.parse(res.body || "[]") as string[][]);
        rows.push(
            ...sampled(found, every, have).map((r) => ({
                ...r,
                old,
                date: captureDate(r.timestamp),
            })),
        );
    }
    return beforeToday(t, rows);
}

async function backfillTarget(
    archive: Archive,
    t: Target,
    opts: { since: string; every: number },
    fx: FxCache,
    report: RunReport,
): Promise<void> {
    const rows = await captures(archive, t, opts.since, opts.every);
    const fail = (url: string, reason: string) =>
        report.failures.push({ actuatorId: t.actuatorId, url, reason });
    if (rows.length === 0) fail(t.url, "no new captures");
    // One capture failing (Wayback timeouts are common) skips only that one.
    for (const row of rows) {
        const cite = archivedUrl(row);
        try {
            const res = await archive.read(rawArchivedUrl(row));
            const c: Capture = {
                date: row.date,
                page: row.original,
                cite,
                old: row.old,
            };
            const page =
                res.status === 200
                    ? { html: res.body }
                    : { error: `capture HTTP ${res.status}` };
            await recordCapture(t, c, page, "wayback", fx, report);
        } catch (e) {
            if (e instanceof Stop) throw e;
            fail(cite, String(e));
        }
    }
}

// A whole number above zero from the command line.
function countArg(argv: string[], key: string, fallback: number): number {
    const v = argOf(argv, key);
    if (v === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(v))
        throw new Error(`--${key} must be a whole number above 0, got "${v}"`);
    return Number(v);
}

export const archiveFetcher = (): PoliteFetcher =>
    new PoliteFetcher({ delayMs: 6000, timeoutMs: 45_000, refusal: REFUSAL });

export async function runBackfill(
    argv: string[],
    fetcher = archiveFetcher(),
    fx = new FxCache(),
): Promise<RunReport> {
    const only = argOf(argv, "only")?.split(",").filter(Boolean);
    const list = targets(only?.length ? only : undefined);
    if (only?.length)
        list.sort((a, b) => only.indexOf(a.actuatorId) - only.indexOf(b.actuatorId));
    const opts = {
        since: argOf(argv, "since") ?? "2018",
        every: countArg(argv, "every", 3),
    };
    const archive = new Archive(fetcher, countArg(argv, "max-requests", 120));
    let history = await readHistory();
    const report: RunReport = {
        title: "Wayback price back-fill",
        date: new Date().toISOString().slice(0, 10),
        added: [],
        review: [],
        failures: [],
        skipped: [],
    };
    const queue = list.slice(0, limitArg(argv));
    for (const [i, t] of queue.entries()) {
        const { actuatorId } = t;
        const skip = skipReason(t);
        if (skip) {
            report.skipped.push({ actuatorId, reason: skip });
            continue;
        }
        const before = report.added.length;
        try {
            await backfillTarget(archive, t, opts, fx, report);
        } catch (e) {
            if (e instanceof Stop)
                report.stopped = {
                    reason: e.message,
                    notRead: queue
                        .slice(i)
                        .filter((x) => !skipReason(x))
                        .map((x) => x.actuatorId),
                };
            else report.failures.push({ actuatorId, url: t.url, reason: String(e) });
        }
        if (!argv.includes("--dry-run") && report.added.length > before) {
            history = mergePoints(history, report.added.slice(before));
            await writeHistory(history);
        }
        if (report.stopped) break;
    }
    return report;
}

if (import.meta.main) {
    const argv = process.argv.slice(2);
    const report = await runBackfill(argv);
    const path = argOf(argv, "report") ?? "price-backfill-report.md";
    await Bun.write(path, renderReport(report));
    if (report.stopped)
        console.log(`::warning::Stopped early. ${report.stopped.reason}`);
    console.log(
        `${report.added.length} added, ${report.review.length} for review. Report: ${path}`,
    );
}
