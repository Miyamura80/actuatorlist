import { findPage } from "../agent/pages";
import { OG_PREFIX, cardImage } from "../og";
import type { Handler, Route } from "../types";
import { DOCS_PAGE } from "./docs-api";

// /og<page path>.jpg: the page's link-preview image.
const card: Handler = async (req) => {
    const { pathname } = new URL(req.url);
    if (!pathname.endsWith(".jpg")) return null;
    const path = pathname.slice(OG_PREFIX.length, -".jpg".length);
    const page = path === DOCS_PAGE.path ? DOCS_PAGE : findPage(path);
    // A page with a ready-made image has no drawn one.
    if (!page || ("image" in page && page.image)) return null;
    return new Response(await cardImage(page), {
        headers: {
            "content-type": "image/jpeg",
            "cache-control": "public, max-age=86400",
        },
    });
};

export const routes: Route[] = [
    { method: "GET", path: `${OG_PREFIX}/:page`, handler: card },
    { method: "GET", path: `${OG_PREFIX}/:section/:page`, handler: card },
];
