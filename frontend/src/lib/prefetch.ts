import { type PageKey, pageKeyOf } from "../../../src/page-routes";

// Gets a page ready while the visitor is still deciding to click: on hover,
// keyboard focus or touch. Chromium opens the whole page out of sight, so the
// click shows it at once; other browsers get its files into their cache.

type PageFiles = Partial<Record<PageKey, { js: string[]; css: string[] }>>;

// Long enough to skip links the pointer or Tab key only passes over.
const DWELL_MS = 65;

const pageFiles = (): Promise<PageFiles> =>
    fetch("/page-chunks.json")
        .then((res): Promise<PageFiles> | PageFiles => (res.ok ? res.json() : {}))
        .catch((): PageFiles => ({}));

function hintFile(url: string, as: "script" | "style") {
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

// The page itself, where the browser can hold one for the next click. It opens
// hidden (public/measurement.js counts it only once it is shown); a browser
// short of memory falls back to the document alone. Only the last link pointed
// at stays open: taking its rules out closes the page before it.
let opened: { path: string; rules: HTMLScriptElement } | undefined;
function hintDocument(path: string) {
    if (opened?.path === path || !HTMLScriptElement.supports?.("speculationrules")) return;
    opened?.rules.remove();
    const rules = document.createElement("script");
    rules.type = "speculationrules";
    rules.textContent = JSON.stringify({ prefetch: [{ urls: [path] }], prerender: [{ urls: [path] }] });
    document.head.append(rules);
    opened = { path, rules };
}

function pageLink(target: EventTarget | null): { url: URL; page: PageKey } | null {
    const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link) return null;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return null;
    const page = pageKeyOf(url.pathname);
    return page && { url, page };
}

// Watches the links under `root`. Call once per page.
export function prefetchPages(root: Document | HTMLElement = document): void {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    let files: Promise<PageFiles> | undefined;
    const asked = new Set<string>();
    const once = (key: string, run: () => void) => {
        if (asked.has(key)) return;
        asked.add(key);
        run();
    };
    const prefetch = async ({ url, page }: { url: URL; page: PageKey }) => {
        const path = url.pathname + url.search;
        hintDocument(path);
        files ??= pageFiles();
        const own = (await files)[page];
        for (const css of own?.css ?? []) once(css, () => hintFile(css, "style"));
        for (const js of own?.js ?? []) once(js, () => hintFile(js, "script"));
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const dwell = (event: Event) => {
        clearTimeout(timer);
        const to = pageLink(event.target);
        if (to) timer = setTimeout(prefetch, DWELL_MS, to);
    };
    root.addEventListener("pointerover", dwell, { passive: true });
    root.addEventListener("focusin", dwell);
    // A finger down is usually a tap; a scroll that starts on a link costs one
    // page's code at most.
    root.addEventListener("touchstart", (event) => {
        const to = pageLink(event.target);
        if (to) prefetch(to);
    }, { passive: true });
}
