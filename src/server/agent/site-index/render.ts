import { absoluteUrl } from "../../site";
import { FOLD_CHEVRON } from "../html/body";
import { esc } from "../html/head";
import { bullets, mdLink, mdText } from "../md";
import { BIG_404 } from "./big-404";
import type { SiteEntry } from "./documents";
import { type IndexGroup, siteIndexGroups } from "./groups";
import { SITE_INDEX_SCRIPT } from "./script";

// The site index (/index) as markdown and as HTML. Folders are native
// <details>, closed at first, with their links already in the markup. The
// filter and "Expand all" need the script, so they stay hidden without it.

const total = (groups: IndexGroup[]) =>
    groups.reduce((n, g) => n + g.entries.length, 0);

export function siteIndexBody(pages: readonly SiteEntry[]): string {
    const groups = siteIndexGroups(pages);
    return [
        "# Site index",
        `Every page on actuatorlist: ${total(groups)} in all.`,
        ...groups.map(
            (g) =>
                `## ${g.label} (${g.entries.length})\n\n${bullets(
                    g.entries.map(
                        (e) =>
                            `${mdLink(e.title, absoluteUrl(e.path))}: ${mdText(e.description)}`,
                    ),
                )}`,
        ),
    ].join("\n\n");
}

const FOLDER_ICON =
    '<svg class="si-folder" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path class="si-shut" d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path class="si-open" d="M5 20h13a2 2 0 0 0 2-1.5L22 12a1.5 1.5 0 0 0-1.5-2H8a2 2 0 0 0-1.8 1.1L2.5 19M5 20a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2h6l2 3h6a2 2 0 0 1 2 2v2"/></svg>';

function count(n: number): string {
    return `<span class="si-count"><span data-count>${n}</span><span class="si-sr"> pages</span></span>`;
}

function rows(entries: SiteEntry[]): string {
    return `<ul>${entries
        .map(
            (e) =>
                `<li><a href="${esc(e.path)}"><span class="si-path">${esc(e.path)}</span><span class="si-text"><span class="si-title">${esc(e.title)}</span><span class="si-desc">${esc(e.description)}</span></span></a></li>`,
        )
        .join("")}</ul>`;
}

function groupHtml(g: IndexGroup): string {
    return g.folder
        ? `<details class="ga-fold" data-group><summary>${FOLD_CHEVRON}${FOLDER_ICON}<h2>${esc(g.label)}</h2>${count(g.entries.length)}</summary>${rows(g.entries)}</details>`
        : `<section data-group><header><h2>${esc(g.label)}</h2>${count(g.entries.length)}</header>${rows(g.entries)}</section>`;
}

// `intro` is what stands above the list: the page heading, with a breadcrumb
// on /index and the missing address on a 404.
function indexHtml(intro: string, pages: readonly SiteEntry[]): string {
    const groups = siteIndexGroups(pages);
    return `<div class="site-index">${intro}<div class="si-bar"><input type="search" placeholder="Filter pages" aria-label="Filter pages" autocomplete="off" spellcheck="false" hidden><span class="si-total" role="status">${total(groups)} pages</span></div><p class="si-empty" hidden></p><div class="si-actions" hidden><button type="button">Expand all</button></div>${groups.map(groupHtml).join("")}</div><script>${SITE_INDEX_SCRIPT}</script>`;
}

export function siteIndexHtml(pages: readonly SiteEntry[]): string {
    return indexHtml(
        '<nav class="si-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Index</li></ol></nav><h1>Site index</h1>',
        pages,
    );
}

export function missingPageHtml(
    title: string,
    pathname: string,
    pages: readonly SiteEntry[],
): string {
    return indexHtml(
        `${BIG_404}<h1 class="si-missing">${esc(title)}: <code>${esc(pathname)}</code></h1>`,
        pages,
    );
}
