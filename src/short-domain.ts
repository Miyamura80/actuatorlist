// Dependency-neutral: imported by the server routes and the browser build.
// Alternate short address for the site. The server redirects it to the
// canonical origin (server/routes/00-legacy-domain.ts).
export const SHORT_DOMAIN = "actu.fyi";

// What replaces "atorlist.com" when the header wordmark swaps: the shared
// "actu" stays where it is.
export const SHORT_DOMAIN_TAIL = SHORT_DOMAIN.slice("actu".length);
