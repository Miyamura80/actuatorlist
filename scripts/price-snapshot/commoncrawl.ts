#!/usr/bin/env bun
import { mkdir } from "node:fs/promises";
import { historyFor } from "../../src/prices/history";
import { crawlCitation, pageOf } from "../../src/prices/page-of";
import {
    type Capture,
    FxCache,
    addresses,
    beforeToday,
    recordCapture,
    skipReason,
} from "./archived";
import { USER_AGENT } from "./fetch";
import { mergePoints, readHistory, writeHistory } from "./history-file";
import { type RunReport, renderReport } from "./report";
import { argOf } from "./snapshot";
import { type Target, targets } from "./targets";

// Common Crawl back-fill: finds the product pages in the public web crawls
// and appends method "commoncrawl" points, with the same checks as the
// Wayback back-fill (archived.ts). Reads the static files on
// data.commoncrawl.org with range requests: a binary search in the crawl's
// cluster.idx, the matching index block, then the one page record.
//
// Every answer is kept on disk, so nothing is asked for twice. Requests go
// out one at a time, --gap seconds apart. On HTTP 403, 429 or 503 the run
// waits ten minutes and doubles the gap; the third such answer ends it.
//
//   bun run scripts/price-snapshot/commoncrawl.ts --crawls=CC-MAIN-2023-50,..
//       --only=id,id [--gap=2] [--cache=dir] [--dry-run] [--report=path]

const HOST = "https://data.commoncrawl.org";
const PAUSE_MS = 10 * 60_000;
const MAX_REFUSALS = 3;
// Bytes of cluster.idx read at the end of the search.
const WINDOW = 6000;
const PROBE = 1200;

// Ends the whole run.
export class CrawlStop extends Error {}

export interface RangeReader {
    // Bytes from..to (inclusive) of a file, and the file's whole size.
    range(path: string, from: number, to: number): Promise<Uint8Array>;
    size(path: string): Promise<number>;
}

export interface ReaderOptions {
    cache: string;
    gapMs?: number;
    fetchImpl?: (url: string, init: RequestInit) => Promise<Response>;
    sleep?: (ms: number) => Promise<void>;
}

export class CrawlReader implements RangeReader {
    sent = 0;
    private refusals = 0;
    private nextAt = 0;
    private gapMs: number;
    private readonly opts: Required<Omit<ReaderOptions, "gapMs">>;

    constructor(opts: ReaderOptions) {
        this.gapMs = Math.max(2000, opts.gapMs ?? 2000);
        this.opts = {
            fetchImpl: (u, i) => fetch(u, i),
            sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
            ...opts,
        };
    }

    async range(path: string, from: number, to: number): Promise<Uint8Array> {
        return (await this.read(path, from, to)).bytes;
    }

    async size(path: string): Promise<number> {
        return (await this.read(path, 0, 1)).size;
    }

    private async read(path: string, from: number, to: number) {
        const name = `${this.opts.cache}/${Bun.hash(path).toString(16)}-${from}-${to}`;
        const kept = Bun.file(name);
        if (await kept.exists())
            return {
                bytes: await kept.bytes(),
                size: Number(await Bun.file(`${name}.size`).text()),
            };
        const res = await this.ask(path, from, to);
        const bytes = await res.bytes();
        const size = Number(res.headers.get("content-range")?.split("/")[1]);
        await mkdir(this.opts.cache, { recursive: true });
        await Bun.write(`${name}.size`, String(size));
        await Bun.write(name, bytes);
        return { bytes, size };
    }

    private async ask(path: string, from: number, to: number): Promise<Response> {
        for (;;) {
            const wait = this.nextAt - Date.now();
            if (wait > 0) await this.opts.sleep(wait);
            this.sent++;
            const res = await this.opts.fetchImpl(`${HOST}/${path}`, {
                headers: { "user-agent": USER_AGENT, range: `bytes=${from}-${to}` },
                signal: AbortSignal.timeout(60_000),
            });
            this.nextAt = Date.now() + this.gapMs;
            // 200 would be a whole file of many gigabytes.
            if (res.status === 206) return res;
            await res.body?.cancel();
            if (![403, 429, 503].includes(res.status))
                throw new Error(`${path}: HTTP ${res.status}`);
            if (++this.refusals >= MAX_REFUSALS)
                throw new CrawlStop(
                    `Common Crawl answered HTTP ${res.status}, the ${MAX_REFUSALS}rd refusal of this run. Come back another day.`,
                );
            await this.opts.sleep(PAUSE_MS);
            this.gapMs *= 2;
        }
    }
}

// "https://www.shop.com/a/b" as the index sorts it: "com,shop)/a/b".
export function indexKey(url: string): string {
    const bare = url.replace(/^https?:\/\/(www\.)?/, "").toLowerCase();
    const slash = bare.indexOf("/");
    const host = slash < 0 ? bare : bare.slice(0, slash);
    const path = slash < 0 ? "/" : bare.slice(slash);
    return `${host.split(".").reverse().join(",")})${path}`;
}

const text = (b: Uint8Array) => new TextDecoder().decode(b);

export interface CrawlRow {
    key: string;
    timestamp: string;
    url: string;
    status: string;
    filename: string;
    offset: number;
    length: number;
}

function parseRow(line: string): CrawlRow[] {
    const m = /^(\S+) (\d{14}) (\{.*\})$/.exec(line);
    if (!m) return [];
    const j = JSON.parse(m[3] as string) as Record<string, string>;
    return [
        {
            key: m[1] as string,
            timestamp: m[2] as string,
            url: j.url ?? "",
            status: j.status ?? "",
            filename: j.filename ?? "",
            offset: Number(j.offset),
            length: Number(j.length),
        },
    ];
}

// Index lines whose key starts with a prefix. cluster.idx holds the first key
// of every block, sorted, so the wanted block is the last one that starts
// before the prefix, plus any that start with it.
export async function lookup(
    reader: RangeReader,
    crawl: string,
    prefix: string,
): Promise<CrawlRow[]> {
    const base = `cc-index/collections/${crawl}/indexes`;
    const idx = `${base}/cluster.idx`;
    const size = await reader.size(idx);
    let lo = 0;
    let hi = size;
    while (hi - lo > WINDOW) {
        const mid = Math.floor((lo + hi) / 2);
        const lines = text(
            await reader.range(idx, mid, Math.min(size - 1, mid + PROBE)),
        ).split("\n");
        if ((lines[1] ?? "~") < prefix) lo = mid;
        else hi = mid;
    }
    const from = Math.max(0, lo - PROBE);
    const lines = text(
        await reader.range(idx, from, Math.min(size - 1, hi + WINDOW)),
    ).split("\n");
    const blocks = (from === 0 ? lines : lines.slice(1))
        .map((l) => l.split("\t"))
        .filter((c) => c.length >= 4);
    const wanted = blocks.filter((b, i) => {
        const next = blocks[i + 1]?.[0] ?? "~";
        const key = b[0] as string;
        return next >= prefix && (key < prefix || key.startsWith(prefix));
    });
    const rows: CrawlRow[] = [];
    for (const [, file, offset, length] of wanted) {
        const start = Number(offset);
        const gz = await reader.range(
            `${base}/${file}`,
            start,
            start + Number(length) - 1,
        );
        const found = text(Bun.gunzipSync(new Uint8Array(gz)))
            .split("\n")
            .filter((l) => l.startsWith(prefix));
        rows.push(...found.flatMap(parseRow));
    }
    return rows;
}

// The HTML inside a gzipped WARC response record.
export function htmlOf(record: Uint8Array): string {
    const parts = text(Bun.gunzipSync(new Uint8Array(record))).split("\r\n\r\n");
    return parts.slice(2).join("\r\n\r\n");
}

const day = (ts: string) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;

const sameAddress = (row: CrawlRow, url: string) =>
    url.endsWith("*")
        ? pageOf(row.url)
              .toLowerCase()
              .startsWith(pageOf(url.slice(0, -1)).toLowerCase())
        : pageOf(row.url).replace(/\/$/, "").toLowerCase() ===
          pageOf(url).replace(/\/$/, "").toLowerCase();

type Found = Capture & { row: CrawlRow };

// Captures of one actuator in some crawls: the first of each address and
// crawl, unless that month already holds a reading of the same page.
async function captures(
    reader: RangeReader,
    t: Target,
    crawls: string[],
): Promise<Found[]> {
    const out: Found[] = [];
    for (const crawl of crawls)
        for (const { url, old } of addresses(t)) {
            const key = indexKey(url.replace(/[*?].*$/, "")).replace(/\/$/, "");
            const row = (await lookup(reader, crawl, key)).find(
                (r) => r.status === "200" && sameAddress(r, url),
            );
            if (!row) continue;
            const date = day(row.timestamp);
            const read = historyFor(t.actuatorId).some(
                (p) =>
                    p.method !== "manual" &&
                    p.date.slice(0, 7) === date.slice(0, 7) &&
                    pageOf(p.url) === pageOf(row.url),
            );
            if (!read)
                out.push({
                    row,
                    date,
                    old,
                    page: row.url,
                    cite: crawlCitation(crawl, row.url),
                });
        }
    return beforeToday(t, out);
}

export async function runCrawlBackfill(
    list: Target[],
    crawls: string[],
    reader: RangeReader,
    fx = new FxCache(),
): Promise<RunReport> {
    const report: RunReport = {
        title: "Common Crawl price back-fill",
        date: new Date().toISOString().slice(0, 10),
        added: [],
        review: [],
        failures: [],
        skipped: [],
    };
    for (const [i, t] of list.entries()) {
        const { actuatorId } = t;
        const skip = skipReason(t);
        if (skip) {
            report.skipped.push({ actuatorId, reason: skip });
            continue;
        }
        try {
            const found = await captures(reader, t, crawls);
            if (!found.length)
                report.failures.push({
                    actuatorId,
                    url: t.url,
                    reason: "no new captures",
                });
            for (const { row, ...c } of found) {
                const raw = await reader.range(
                    row.filename,
                    row.offset,
                    row.offset + row.length - 1,
                );
                await recordCapture(
                    t,
                    c,
                    { html: htmlOf(raw) },
                    "commoncrawl",
                    fx,
                    report,
                );
            }
        } catch (e) {
            if (e instanceof CrawlStop) {
                report.stopped = {
                    reason: e.message,
                    notRead: list.slice(i).map((x) => x.actuatorId),
                };
                break;
            }
            report.failures.push({ actuatorId, url: t.url, reason: String(e) });
        }
    }
    return report;
}

if (import.meta.main) {
    const argv = process.argv.slice(2);
    const listed = (k: string) => (argOf(argv, k) ?? "").split(",").filter(Boolean);
    const only = listed("only");
    const crawls = listed("crawls");
    if (!only.length || !crawls.length)
        throw new Error(
            "--only and --crawls are required: look up a few pages at a time",
        );
    const reader = new CrawlReader({
        cache: argOf(argv, "cache") ?? "node_modules/.cache/commoncrawl",
        gapMs: Number(argOf(argv, "gap") ?? 2) * 1000,
    });
    const report = await runCrawlBackfill(targets(only), crawls, reader);
    if (!argv.includes("--dry-run") && report.added.length)
        await writeHistory(mergePoints(await readHistory(), report.added));
    await Bun.write(
        argOf(argv, "report") ?? "price-crawl-report.md",
        renderReport(report),
    );
    console.log(
        `${report.added.length} added, ${report.review.length} for review, ${reader.sent} requests.`,
    );
}
