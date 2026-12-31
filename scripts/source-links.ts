import { lookup } from "node:dns/promises";
import { mapGrouped, siteOf } from "./parallel";

// Opens every link in the source registries (src/**/*sources.ts) and reports
// the ones that no longer work, each with its latest Wayback Machine copy.
// Run monthly by .github/workflows/source-links.yaml. It never edits a source,
// and dead links do not fail the run.
//
//   bun run scripts/source-links.ts [--report=source-links.md]
//
// Only a page that says it is gone counts as dead. Many sites refuse automated
// visits (403, 429, a timeout), so those are counted as "not checked".

const SITES_AT_ONCE = 24;
const TIMEOUT_MS = 20_000;
const REGISTRY_GLOB = "src/**/*sources.ts";
// Spreads the other registries, so it is named only for links of its own.
const COMBINED = "src/supply-chain/sources.ts";
const HEADERS = {
    // crates.io and others answer 404 unless the client asks for HTML.
    accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
    "accept-language": "en",
    "user-agent": "Mozilla/5.0 (compatible; actuatorlist-link-check)",
};

export interface SourceLink {
    url: string;
    title: string;
    files: string[];
}

export type Verdict =
    | { state: "ok" }
    | { state: "dead"; reason: string }
    | { state: "unchecked"; reason: string };

type Checked = SourceLink & { verdict: Verdict; archived?: string | null };

// Finds every object with an http(s) `url` in a module's exports, so a new
// registry is covered without being listed here.
export function linksIn(exported: unknown): { url: string; title: string }[] {
    const found: { url: string; title: string }[] = [];
    const seen = new Set<object>();
    const walk = (value: unknown) => {
        if (typeof value !== "object" || value === null || seen.has(value)) return;
        seen.add(value);
        const { url, title } = value as { url?: unknown; title?: unknown };
        if (typeof url === "string" && /^https?:\/\//.test(url))
            found.push({ url, title: typeof title === "string" ? title : url });
        for (const child of Object.values(value)) walk(child);
    };
    walk(exported);
    return found;
}

export async function collectLinks(): Promise<SourceLink[]> {
    const links = new Map<string, SourceLink>();
    const files = [...new Bun.Glob(REGISTRY_GLOB).scanSync(".")].sort();
    for (const file of files) {
        const exported = { ...(await import(`../${file}`)) };
        for (const { url, title } of linksIn(exported)) {
            const link = links.get(url) ?? { url, title, files: [] };
            if (!link.files.includes(file)) link.files.push(file);
            links.set(url, link);
        }
    }
    for (const link of links.values())
        if (link.files.length > 1)
            link.files = link.files.filter((file) => file !== COMBINED);
    return [...links.values()];
}

const isHome = (url: string) => {
    const { pathname, search } = new URL(url);
    return search === "" && /^\/([a-z]{2}(-[a-z]{2})?\/?)?$/i.test(pathname);
};

export function judge(url: string, status: number, finalUrl: string): Verdict {
    if (status === 404 || status === 410)
        return { state: "dead", reason: `page not found (${status})` };
    if (status < 200 || status >= 300)
        return { state: "unchecked", reason: `HTTP ${status}` };
    if (!isHome(url) && isHome(finalUrl))
        return { state: "dead", reason: "now redirects to a home page" };
    return { state: "ok" };
}

async function visit(url: string): Promise<Verdict> {
    try {
        const res = await fetch(url, {
            headers: HEADERS,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        await res.body?.cancel();
        return judge(url, res.status, res.url || url);
    } catch (error) {
        const code = await lookup(new URL(url).hostname).then(
            () => null,
            (e: { code?: string }) => e.code,
        );
        if (code === "ENOTFOUND")
            return { state: "dead", reason: "site no longer exists" };
        return {
            state: "unchecked",
            reason: error instanceof Error ? error.name : "failed",
        };
    }
}

// A failure is tried once more after a pause, so one bad moment is not a report.
async function check(url: string): Promise<Verdict> {
    const first = await visit(url);
    if (first.state === "ok") return first;
    await Bun.sleep(3000);
    return visit(url);
}

// The latest archived copy; null when there is none, undefined when the
// archive could not be asked.
async function archivedCopy(url: string): Promise<string | null | undefined> {
    try {
        const res = await fetch(
            `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`,
            { signal: AbortSignal.timeout(TIMEOUT_MS) },
        );
        if (!res.ok) return undefined;
        const body = (await res.json()) as {
            archived_snapshots?: { closest?: { url?: string } };
        };
        const copy = body.archived_snapshots?.closest?.url;
        return copy ? copy.replace(/^http:/, "https:") : null;
    } catch {
        return undefined;
    }
}

const archiveNote = (archived: string | null | undefined) => {
    if (archived) return archived;
    return archived === null ? "none found" : "archive did not answer";
};

export function buildReport(checked: Checked[]): string {
    const count = (state: Verdict["state"]) =>
        checked.filter((link) => link.verdict.state === state).length;
    const lines = [
        `${checked.length} source links: ${count("ok")} work, ${count("dead")} are dead, ${count("unchecked")} could not be checked because the site refused or timed out.`,
        "",
    ];
    for (const link of checked) {
        if (link.verdict.state !== "dead") continue;
        lines.push(
            `- ${link.title.replace(/\s+/g, " ")}: ${link.verdict.reason}`,
            `    - Link: ${link.url}`,
            `    - Archived copy: ${archiveNote(link.archived)}`,
            `    - Cited in: ${link.files.map((file) => `\`${file}\``).join(", ")}`,
        );
    }
    return `${lines.join("\n").trimEnd()}\n`;
}

async function main() {
    const report =
        process.argv.find((a) => a.startsWith("--report="))?.slice(9) ??
        "source-links.md";
    const links = await collectLinks();
    const checked = await mapGrouped(
        links,
        (link) => siteOf(link.url),
        SITES_AT_ONCE,
        async (link): Promise<Checked> => ({
            ...link,
            verdict: await check(link.url),
        }),
    );
    // The archive limits bursts, so it is asked one link at a time.
    for (const link of checked)
        if (link.verdict.state === "dead") link.archived = await archivedCopy(link.url);
    const text = buildReport(checked);
    await Bun.write(report, text);
    console.log(text);
    const dead = checked.filter((link) => link.verdict.state === "dead").length;
    if (process.env.GITHUB_OUTPUT) {
        const { appendFile } = await import("node:fs/promises");
        await appendFile(process.env.GITHUB_OUTPUT, `dead=${dead}\n`);
    }
}

if (import.meta.main) await main();
