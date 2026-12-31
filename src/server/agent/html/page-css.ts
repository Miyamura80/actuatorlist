import { DIST_DIR } from "../../static";

// Puts the CSS rules a page uses into the page, and loads its stylesheets
// without holding up the first paint. The stylesheets still arrive in the same
// place and order, so they settle every rule as before. The rule lists come
// from the build (frontend/scripts/split-css.ts); without a build nothing changes.

export type CssPart =
    // Always kept, or kept when one of its selectors has all it needs.
    | { css: string; needs?: string[][] }
    | { css: string; keyframes: string }
    | { open: string; parts: CssPart[] };

type Sheets = Record<string, CssPart[]>;

let cache: Sheets | null = null;

async function builtSheets(): Promise<Sheets> {
    if (cache) return cache;
    const file = Bun.file(`${DIST_DIR}/page-css.json`);
    cache = (await file.exists()) ? ((await file.json()) as Sheets) : {};
    return cache;
}

function namesIn(html: string): Set<string> {
    const names = new Set<string>();
    for (const [, value = ""] of html.matchAll(/\s(?:class|id)="([^"]*)"/g))
        for (const name of value
            .replaceAll("&amp;", "&")
            .replaceAll("&gt;", ">")
            .split(/\s+/))
            names.add(name);
    return names;
}

// The rules of one stylesheet that can match something in the page.
export function usedCss(parts: readonly CssPart[], names: ReadonlySet<string>): string {
    const keep = (list: readonly CssPart[]): string =>
        list
            .map((part) => {
                if ("parts" in part) {
                    const inner = keep(part.parts);
                    return inner && `${part.open}${inner}}`;
                }
                if ("keyframes" in part) return "";
                const used =
                    !part.needs ||
                    part.needs.some((all) => all.every((n) => names.has(n)));
                return used ? part.css : "";
            })
            .join("");
    const rules = keep(parts);
    const moves = parts.filter((p) => "keyframes" in p && rules.includes(p.keyframes));
    return rules + moves.map((p) => ("css" in p ? p.css : "")).join("");
}

const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/g;

// A preload does not block painting; once it is here it becomes the stylesheet.
// frontend/src/lib/styles-ready.ts waits for the ones marked data-page-css.
function deferred(tag: string, own: boolean): string {
    const preload = tag
        .replace('rel="stylesheet"', 'rel="preload" as="style"')
        .replace(
            /\s*\/?>$/,
            `${own ? " data-page-css" : ""} onload="this.onload=null;this.rel='stylesheet'" onerror="this.dataset.failed=''">`,
        );
    return `${preload}<noscript>${tag}</noscript>`;
}

export async function withPageCss(
    html: string,
    sheets = builtSheets(),
): Promise<string> {
    const built = await sheets;
    const names = namesIn(html);
    const hrefOf = (tag: string) => /\bhref="([^"]+)"/.exec(tag)?.[1] ?? "";
    // A stylesheet the build does not know has to block, and so do the fonts then.
    const tags = html.match(STYLESHEET) ?? [];
    if (!tags.some((tag) => built[hrefOf(tag)])) return html;
    return html.replace(STYLESHEET, (tag) => {
        const href = hrefOf(tag);
        const parts = built[href];
        if (parts)
            return `<style>${usedCss(parts, names)}</style>${deferred(tag, true)}`;
        return href.startsWith("https://fonts.googleapis.com/")
            ? deferred(tag, false)
            : tag;
    });
}
