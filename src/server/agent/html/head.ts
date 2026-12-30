import { SITE_NAME, absoluteUrl } from "../../site";
import { toAbsolute } from "../jsonld";
import { PATHS } from "../links";
import defaultCardStamp from "../og-cards/image.json";

// <head> tags shared by the enriched SPA shell and the server-rendered pages.

export interface HeadMeta {
    path: string;
    title: string;
    description: string;
    // Omitted on pages without a markdown twin (the 404 page).
    markdownPath?: string;
    ogType?: string;
    image?: string;
    jsonLd?: Record<string, unknown>;
    noindex?: boolean;
    // A noindex variant of an indexable page (e.g. a /compare selection) keeps
    // the page's canonical; a page that is itself noindex gets none.
    canonicalWhenNoindex?: boolean;
}

// Every link-preview image is this size.
const IMAGE_SIZE = { width: 1200, height: 630 };

export const HOME_IMAGE = `${PATHS.ogImage}?v=${defaultCardStamp.version}`;

export function esc(s: string): string {
    return Bun.escapeHTML(s);
}

// JSON inside <script> must not be able to close the element.
function scriptJson(value: unknown): string {
    return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function documentTitle(title: string): string {
    return title.toLowerCase().includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
}

// The tags chat apps and social sites build a link preview from.
export function previewTags(
    m: Pick<HeadMeta, "path" | "title" | "description" | "ogType" | "image">,
): string[] {
    const url = absoluteUrl(m.path);
    // The image's own hash, so link-preview scrapers refetch a new card.
    const image = toAbsolute(m.image ?? HOME_IMAGE);
    const title = documentTitle(m.title);
    return [
        `<meta property="og:site_name" content="${SITE_NAME}">`,
        `<meta property="og:type" content="${esc(m.ogType ?? "website")}">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(m.description)}">`,
        `<meta property="og:url" content="${esc(url)}">`,
        `<meta property="og:image" content="${esc(image)}">`,
        `<meta property="og:image:width" content="${IMAGE_SIZE.width}">`,
        `<meta property="og:image:height" content="${IMAGE_SIZE.height}">`,
        `<meta property="og:image:alt" content="${esc(title)}">`,
        `<meta property="og:locale" content="en_US">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${esc(title)}">`,
        `<meta name="twitter:description" content="${esc(m.description)}">`,
        `<meta name="twitter:image" content="${esc(image)}">`,
    ];
}

export function headTags(m: HeadMeta): string {
    const url = absoluteUrl(m.path);
    const tags = [
        `<link rel="describedby" type="text/plain" href="${PATHS.llms}" title="llms.txt">`,
        `<link rel="service-desc" type="application/vnd.oai.openapi+json" href="${PATHS.openapi}">`,
        `<link rel="ard" type="application/json" href="${PATHS.ard}">`,
        `<link rel="sitemap" type="application/xml" href="${PATHS.sitemap}">`,
        ...previewTags(m),
    ];
    if (m.noindex) tags.push(`<meta name="robots" content="noindex, follow">`);
    if (!m.noindex || m.canonicalWhenNoindex)
        tags.unshift(`<link rel="canonical" href="${esc(url)}">`);
    if (m.markdownPath) {
        tags.unshift(
            `<link rel="alternate" type="text/markdown" href="${esc(m.markdownPath)}" title="Markdown">`,
        );
    }
    if (m.jsonLd) {
        tags.push(
            `<script type="application/ld+json">${scriptJson(m.jsonLd)}</script>`,
        );
    }
    return tags.join("\n    ");
}
