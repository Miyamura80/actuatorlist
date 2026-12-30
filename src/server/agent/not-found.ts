import { absoluteUrl } from "../site";
import { renderStandalone } from "./html/render";
import { PATHS } from "./links";
import { bullets, mdDocument, mdLink } from "./md";
import {
    htmlResponse,
    jsonResponse,
    markdownResponse,
    textResponse,
    wantsMarkdown,
} from "./negotiate";
import { allPages } from "./pages";
import { missingPageHtml } from "./site-index/render";

// A real 404 for every unknown path (no soft-404 SPA shell). People get the
// whole site index under a short heading, agents a few links in markdown, and
// API and well-known paths JSON problem details. A missing image or script is
// never read as a page, so it gets one line of text.

const TITLE = "Page not found";
const DESCRIPTION = "There is no page at this address on actuatorlist.";

const ASSET =
    /\.(avif|css|gif|ico|jpe?g|js|json|map|mjs|mp4|pdf|png|svg|ttf|webmanifest|webp|woff2?|xml)$/i;

function body(pathname: string): string {
    return [
        `# ${TITLE}`,
        `Nothing lives at \`${pathname.replace(/`/g, "")}\` on actuatorlist.`,
        bullets([
            mdLink("Every page", absoluteUrl(PATHS.siteIndexMd)),
            mdLink("llms.txt index for agents", absoluteUrl(PATHS.llms)),
            mdLink("REST API reference", absoluteUrl(PATHS.apiDocsMd)),
        ]),
    ].join("\n\n");
}

function problem(pathname: string): Response {
    return jsonResponse(
        {
            type: "about:blank",
            title: "Not Found",
            status: 404,
            detail: `No resource at ${pathname}. See ${absoluteUrl(PATHS.apiIndex)} for the API index, ${absoluteUrl(PATHS.llms)} for every agent surface and ${absoluteUrl(PATHS.siteIndex)} for every page.`,
            instance: pathname,
        },
        "application/problem+json",
        404,
    );
}

export function notFound(req: Request): Response {
    const pathname = new URL(req.url).pathname;
    if (/^\/(api|\.well-known)(\/|$)/.test(pathname)) return problem(pathname);
    if (ASSET.test(pathname)) {
        const res = textResponse(
            `Not found: ${pathname}\n`,
            "text/plain; charset=utf-8",
            404,
        );
        // During a deploy an old server can miss a new file, and a tab opened
        // before it can ask for an old one: no cache may hold on to the miss.
        res.headers.set("cache-control", "no-store");
        return res;
    }
    const md = body(pathname);
    if (wantsMarkdown(req) || /\.(md|txt)$/.test(pathname)) {
        const meta = { title: TITLE, description: DESCRIPTION, canonical: pathname };
        return markdownResponse(mdDocument(meta, md), 404);
    }
    return htmlResponse(
        renderStandalone({
            meta: {
                path: pathname,
                title: TITLE,
                description: DESCRIPTION,
                noindex: true,
            },
            markdown: md,
            visual: missingPageHtml(TITLE, pathname, allPages()),
        }),
        404,
    );
}
