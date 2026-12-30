interface PageBase {
    path: string;
    title: string;
    description: string;
    updatedAt?: string;
    ogType?: "website" | "product" | "article";
    image?: string;
    body: () => string;
    jsonLd: () => Record<string, unknown>[];
    // Served but kept out of search: robots noindex, no sitemap or llms.txt.
    noindex?: boolean;
}

// The part of the body that stays visible after React mounts, rendered below
// #root.
export interface PersistentPart {
    // The Markdown heading it starts from.
    from: string;
    label: string;
    // Give its h2s ids from their text, for in-page links.
    headingIds?: boolean;
    // Rewrite the rendered HTML (not the .md twin), e.g. to draw a Markdown
    // list as visual rows.
    html?: (html: string) => string;
}

// A React route: the server supplies the head and the fallback body.
export interface SpaPage extends PageBase {
    kind: "spa";
    // Static HTML (e.g. a server-rendered map) placed after the fallback's H1,
    // so the page has its picture before the bundle loads.
    prerender?: () => string;
    persistent?: PersistentPart;
}

// A complete server-rendered document.
export interface StaticPage extends PageBase {
    kind: "static";
    layout?: "editorial";
    visual?: () => string;
}

export type Page = SpaPage | StaticPage;
