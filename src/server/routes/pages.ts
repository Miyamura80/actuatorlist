import { ACTUATORS } from "@/catalog";
import {
    canonicalComparisonPath,
    comparisonDirectory,
} from "@/catalog/comparison-registry";
import { LIVE_COUNTRY_PATHS } from "@/supply-chain/country-pages";
import { span } from "@/telemetry/span";
import { compareBody, compareVisual } from "../agent/compare";
import { renderSpaPage, renderStaticPage } from "../agent/html/render";
import { PATHS } from "../agent/links";
import { agentView } from "../agent/llms";
import { agentsBody, authBody, pricingBody } from "../agent/manifests";
import { mdDocument, mdStandalone } from "../agent/md";
import { htmlResponse, markdownResponse, wantsMarkdown } from "../agent/negotiate";
import { findPage, findPageForMarkdown, pageMarkdown } from "../agent/pages";
import {
    AGENTS_MD,
    AUTH_MD,
    PRICING_MD,
    type SiteEntry,
} from "../agent/site-index/documents";
import { measurementHtml } from "../measurement";
import type { Handler, Route } from "../types";

// HTML pages and their markdown twins. Each page answers:
//   Accept: text/markdown or an AI reader's User-Agent -> markdown
//   /?mode=agent                                         -> agent view (markdown)
//   anything else                                         -> HTML
// and every page also serves its twin directly: `<path>.md`, except the two in
// MARKDOWN_PATHS (agent/pages.ts).

const comparisons = comparisonDirectory(ACTUATORS);
function comparisonRedirect(url: URL): Response | null {
    const canonical = canonicalComparisonPath(url.pathname, comparisons);
    return canonical && canonical !== url.pathname
        ? new Response(null, {
              status: 301,
              headers: { location: `${canonical}${url.search}` },
          })
        : null;
}

function comparisonRobots(response: Response, path: string, url: URL): Response {
    if (path === "/compare" && url.searchParams.has("compare")) {
        response.headers.set("X-Robots-Tag", "noindex, follow");
    }
    return response;
}

// Markdown twin of a page; a noindex page keeps noindex on its twin too,
// since the HTML robots meta tag does not reach markdown readers.
function twinResponse(p: Parameters<typeof pageMarkdown>[0]): Response {
    const res = markdownResponse(span("markdown.render", () => pageMarkdown(p)));
    if (p.noindex) res.headers.set("x-robots-tag", "noindex");
    return res;
}

const page: Handler = async (req) => {
    const url = new URL(req.url);
    const redirect = comparisonRedirect(url);
    if (redirect) return redirect;
    const found = findPage(url.pathname);
    if (!found) return null;
    if (found.path === "/" && url.searchParams.get("mode") === "agent") {
        return markdownResponse(
            mdDocument(
                {
                    title: "actuatorlist agent view",
                    description: "Endpoints, auth and capabilities for AI agents.",
                    canonical: "/",
                },
                agentView(),
            ),
        );
    }
    const selected =
        found.path === "/compare"
            ? { ...found, body: () => compareBody(url.search) }
            : found;
    if (wantsMarkdown(req))
        return comparisonRobots(twinResponse(selected), found.path, url);
    const html = await span(
        "html.render",
        () =>
            found.kind === "spa"
                ? renderSpaPage(
                      selected,
                      found.path === "/compare" ? compareVisual(url.search) : undefined,
                      (found.noindex ?? false) ||
                          (found.path === "/compare" &&
                              url.searchParams.has("compare")),
                  )
                : renderStaticPage(found),
        { attributes: { "app.page.kind": found.kind } },
    );
    return comparisonRobots(
        htmlResponse(span("html.measurement", () => measurementHtml(html, found.path))),
        found.path,
        url,
    );
};

const twin: Handler = (req) => {
    const url = new URL(req.url);
    const redirect = comparisonRedirect(url);
    if (redirect) return redirect;
    const found = findPageForMarkdown(url.pathname);
    return found
        ? comparisonRobots(
              twinResponse(
                  found.path === "/compare"
                      ? { ...found, body: () => compareBody(url.search) }
                      : found,
              ),
              found.path,
              url,
          )
        : null;
};

function doc({ path, title, description }: SiteEntry, body: () => string) {
    return {
        method: "GET",
        path,
        handler: () =>
            markdownResponse(
                mdStandalone({ title, description, canonical: path }, body()),
            ),
    } satisfies Route;
}

const PAGE_PATHS = [
    "/",
    "/index.html",
    "/compare",
    "/actuators",
    "/actuators/:id",
    "/robots",
    "/robot",
    PATHS.siteIndex,
    PATHS.agentsPage,
    "/startups",
    "/investors",
    "/faq",
    "/about",
    "/contributors",
    "/contact",
    "/privacy",
    "/guides",
    "/guides/:slug",
    "/comparisons/:slug",
    "/tools/:slug",
    "/lab/supply-chain",
    "/humanoids",
    "/sc",
    "/metals",
    "/metals/:slug",
    "/policy",
    "/open-source",
    "/benchmarks",
    "/heat",
    "/manufacturing",
    "/alts",
    "/bom",
    "/idiot",
    "/bom/:slug",
    ...LIVE_COUNTRY_PATHS,
    "/sdk",
    "/people",
    "/trends",
    "/market",
    "/prices",
    "/patents",
];

// Standalone agent documents open with their H1 (no frontmatter). /agents.md
// is registered before the generic `/:file` twin so it gets the same shape.
export const routes: Route[] = [
    doc(AGENTS_MD, agentsBody),
    doc(AUTH_MD, authBody),
    doc(PRICING_MD, pricingBody),
    ...PAGE_PATHS.map((path): Route => ({ method: "GET", path, handler: page })),
    { method: "GET", path: "/:file", handler: twin },
    { method: "GET", path: "/actuators/:file", handler: twin },
    { method: "GET", path: "/guides/:file", handler: twin },
    { method: "GET", path: "/comparisons/:file", handler: twin },
    { method: "GET", path: "/tools/:file", handler: twin },
    { method: "GET", path: "/lab/:file", handler: twin },
    { method: "GET", path: "/bom/:file", handler: twin },
    { method: "GET", path: "/metals/:file", handler: twin },
];
