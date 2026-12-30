import { type PageKey, pageKeyOf } from "../../../src/page-routes";

// Fetches a page's code while the visitor is still deciding to click: on
// hover, keyboard focus or touch. Opening a page is a new document, so this
// only fills the browser cache and never runs the page's code here.

type PageFiles = Partial<Record<PageKey, { js: string[]; css: string[] }>>;

// Long enough to skip links the pointer or Tab key only passes over.
const DWELL_MS = 65;

let files: Promise<PageFiles> | undefined;
function pageFiles(): Promise<PageFiles> {
    files ??= fetch("/page-chunks.json")
        .then((res): Promise<PageFiles> | PageFiles => (res.ok ? res.json() : {}))
        .catch((): PageFiles => ({}));
    return files;
}

const asked = new Set<string>();

function hint(url: string, as: "script" | "style") {
    if (asked.has(url)) return;
    asked.add(url);
    const link = document.createElement("link");
    if (link.relList.supports?.("prefetch")) {
        link.rel = "prefetch";
        link.as = as;
        link.href = url;
        document.head.append(link);
    } else {
        // Safari has no prefetch links; the response still lands in its cache.
        fetch(url, { priority: "low" }).catch(() => {});
    }
}

// The document itself, where the browser can hold one for the next click.
function hintDocument(path: string) {
    if (asked.has(path) || !HTMLScriptElement.supports?.("speculationrules")) return;
    asked.add(path);
    const rules = document.createElement("script");
    rules.type = "speculationrules";
    rules.textContent = JSON.stringify({ prefetch: [{ urls: [path] }] });
    document.head.append(rules);
}

async function prefetchPage(url: URL, page: PageKey) {
    hintDocument(url.pathname + url.search);
    const own = (await pageFiles())[page];
    for (const css of own?.css ?? []) hint(css, "style");
    for (const js of own?.js ?? []) hint(js, "script");
}

function pageLink(target: EventTarget | null): { url: URL; page: PageKey } | null {
    const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link) return null;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return null;
    const page = pageKeyOf(url.pathname);
    return page && { url, page };
}

let started = false;

export function prefetchPages(): void {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (started || connection?.saveData) return;
    started = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const dwell = (event: Event) => {
        clearTimeout(timer);
        const to = pageLink(event.target);
        if (to) timer = setTimeout(prefetchPage, DWELL_MS, to.url, to.page);
    };
    document.addEventListener("pointerover", dwell, { passive: true });
    document.addEventListener("focusin", dwell);
    // A finger down is usually a tap; a scroll that starts on a link costs one
    // page's code at most.
    document.addEventListener("touchstart", (event) => {
        const to = pageLink(event.target);
        if (to) prefetchPage(to.url, to.page);
    }, { passive: true });
}
