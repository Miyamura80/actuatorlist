import { publicFooter } from "../../../public-navigation";
import { cardUrl } from "../../og";
import { DIST_DIR } from "../../static";
import { graph } from "../jsonld";
import type { Page, PersistentPart, SpaPage, StaticPage } from "../page-types";
import { markdownPath } from "../pages";
import {
    FOLD_SCRIPT,
    foldLimits,
    foldQuestions,
    foldWorkedExamples,
    markdownToHtml,
    pageBody,
    withHeadingIds,
    withSectionIcons,
} from "./body";
import { type HeadMeta, documentTitle, esc, headTags } from "./head";
import { pageChunkTags } from "./page-chunks";
import { withPageCss } from "./page-css";
import { PAGE_CSS } from "./style";
import { withToolCards } from "./tool-cards";

// HTML for every page: the React shell enriched at serve time (SPA pages) or a
// complete server-rendered document (trust pages, 404).

const FONTS =
    "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600&display=swap";

// Used when frontend/dist has not been built (tests, bare checkouts).
const FALLBACK_SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="" />
    <title>actuatorlist</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

let shellCache: string | null = null;

async function loadShell(): Promise<string> {
    if (shellCache !== null) return shellCache;
    const file = Bun.file(`${DIST_DIR}/index.html`);
    shellCache = (await file.exists()) ? await file.text() : FALLBACK_SHELL;
    return shellCache;
}

function headMeta(page: Page, noindex = page.noindex ?? false): HeadMeta {
    return {
        path: page.path,
        title: page.title,
        description: page.description,
        markdownPath: markdownPath(page),
        ogType: page.ogType,
        image: page.image ?? cardUrl(page),
        jsonLd: graph(page.jsonLd()),
        noindex,
        canonicalWhenNoindex: noindex && !page.noindex,
    };
}

// A page's server-rendered picture (e.g. a map), placed after its H1.
function withPicture(page: SpaPage, html: string): string {
    const picture = page.prerender?.() ?? "";
    return picture ? html.replace("</h1>", `</h1>${picture}`) : html;
}

// The visible section after #root: the page's Markdown from `persistent.from`
// on, with folds, icons and cards, then the footer.
function persistentSection(part: PersistentPart, content: string): string {
    const rendered = withToolCards(
        foldLimits(
            withSectionIcons(
                foldQuestions(
                    foldWorkedExamples(
                        part.headingIds
                            ? withHeadingIds(markdownToHtml(content))
                            : markdownToHtml(content),
                    ),
                ),
            ),
        ),
    );
    const html = part.html ? part.html(rendered) : rendered;
    // Folded sections open when a link or the URL hash points inside them.
    const foldScript = html.includes('class="ga-fold')
        ? `<script>${FOLD_SCRIPT}</script>`
        : "";
    return `<section class="ga-page" id="catalog-content" tabindex="-1" aria-label="${esc(part.label)}"><div class="ga-main">${html}</div></section>${foldScript}${publicFooter()}`;
}

// The page as the frontend's own React tree draws it, written by the frontend
// build; no React dependency at runtime. The visitor sees the page itself at
// once, and nothing jumps when React mounts. Null on bare checkouts, which keep
// the catalog fallback, and on /compare, whose picture depends on the query.
async function builtHtml(page: SpaPage): Promise<string | null> {
    const name =
        page.path === "/actuators"
            ? "actuators"
            : page.ogType === "product"
              ? page.path.replace("/actuators/", "actuator-pages/")
              : `pages${page.path === "/" ? "/index" : page.path}`;
    const file = Bun.file(`${DIST_DIR}/${name}.html`);
    return (await file.exists()) ? file.text() : null;
}

// The drawn page folds many facts away until someone opens them. Readers that
// run no scripts, such as crawlers, still get the full text: it follows the
// drawn page and goes when React mounts, before anyone scrolls that far.
// /actuators and the part pages keep theirs in a section of their own.
function recordBelow(page: SpaPage, body: string): string {
    if (page.path === "/actuators" || page.ogType === "product") return "";
    const text = body.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/, "");
    return `<div class="ga-page" style="content-visibility:auto">${text}</div>`;
}

// React owns #root: only the built /actuators page is hydrated; other fallbacks mount.
// Catalog facts and homepage FAQ live in visible siblings, rendered from the
// same markdown as the agent twins (FAQ answers also supply JSON-LD). React's
// visuals stay intact without discarding that substantive content.
export async function renderSpaPage(
    page: SpaPage,
    visual?: string,
    noindex = page.noindex ?? false,
): Promise<string> {
    const meta = headMeta(page, noindex);
    const body = page.body();
    const part = page.persistent;
    const split = part ? body.indexOf(part.from) : -1;
    const fallback = split < 0 ? body : body.slice(0, split);
    const content = split < 0 ? "" : body.slice(split);
    const fallbackBody = pageBody(fallback, false, undefined, page.path, !content);
    const fallbackHtml = `<div class="ga-page">${withPicture(page, fallbackBody)}</div>`;
    const built = await builtHtml(page);
    const galleryHtml = page.path === "/actuators" ? built : null;
    const prerender = built
        ? built + recordBelow(page, fallbackBody)
        : (visual ?? fallbackHtml);
    const persistent = part && content ? persistentSection(part, content) : "";
    const chunks = await pageChunkTags(page.path);
    const rewriter = new HTMLRewriter()
        .on("html", {
            element: (el) => {
                el.setAttribute("lang", "en");
            },
        })
        .on("title", {
            element: (el) => {
                el.setInnerContent(documentTitle(page.title));
            },
        })
        .on('meta[name="description"]', {
            element: (el) => {
                el.setAttribute("content", page.description);
            },
        })
        .on("head", {
            element: (el) => {
                el.append(
                    `${headTags(meta)}\n<style>${PAGE_CSS}</style>\n${chunks.head}`,
                    {
                        html: true,
                    },
                );
            },
        })
        .on("div#root", {
            element: (el) => {
                el.setInnerContent(prerender, { html: true });
                if (galleryHtml) {
                    el.setAttribute("data-gallery-prerender", "true");
                    // The real gallery is the no-JavaScript fallback too. Keep
                    // the loaded page unchanged; canonical Markdown stays intact.
                }
                if (persistent) el.after(persistent, { html: true });
            },
        })
        .on("body", {
            element: (el) => {
                el.append(chunks.bodyEnd, { html: true });
            },
        });
    return withPageCss(rewriter.transform(await loadShell()));
}

export interface StandaloneDoc {
    meta: HeadMeta;
    markdown: string;
    editorial?: boolean;
    visual?: string;
}

// A complete server-rendered document in the site's look.
export function renderStandalone({
    meta,
    markdown,
    editorial = false,
    visual,
}: StandaloneDoc): string {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(documentTitle(meta.title))}</title>
    <meta name="description" content="${esc(meta.description)}">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="${FONTS}" rel="stylesheet">
    ${headTags(meta)}
    <style>${PAGE_CSS}</style>
  </head>
  <body class="ga-page${editorial ? " ga-editorial" : ""}">
${pageBody(markdown, editorial, visual, meta.path)}
  </body>
</html>
`;
}

export function renderStaticPage(page: StaticPage): string {
    return renderStandalone({
        meta: headMeta(page),
        markdown: page.body(),
        editorial: page.layout === "editorial",
        visual: page.visual?.(),
    });
}
