import { StrictMode, useLayoutEffect } from "react";
import { createRoot, hydrateRoot, type Root as ReactRoot } from "react-dom/client";
import { CommandPalette } from "./components/CommandPalette";
import { loadChunk } from "./lib/chunk-reload";
import { prefetchPages } from "./lib/prefetch";
import { stylesReady } from "./lib/styles-ready";
import { type PageComponent, loadPage } from "./pages";

// A pathname change is always a new document (lib/router.tsx), so one mount
// shows one page.
function Root({ Page, menuOpen, restoreFragment }: { Page: PageComponent; menuOpen: boolean; restoreFragment: () => void }) {
    useLayoutEffect(restoreFragment, [restoreFragment]);
    // The command palette lives beside the page so Cmd+K works on every route.
    return (
        <>
            <Page menuOpen={menuOpen} />
            <CommandPalette />
        </>
    );
}

// Only restore the comparison category being navigated to. Other fragments,
// selections, gallery hydration and controls already focused by the user are
// untouched. This callback runs once at the SSR replacement commit, not on
// subsequent selection/history renders (including StrictMode's effect replay).
function comparisonFragmentRestorer(container: HTMLElement): () => void {
    const hash = window.location.hash;
    const id = hash.slice(1);
    const target = document.getElementById(id);
    const active = document.activeElement;
    const restore = window.location.pathname === "/compare" &&
        /^compare-[a-z_]+$/.test(id) && target !== null && container.contains(target) &&
        (active === target || active === document.body);
    const top = target ? target.getBoundingClientRect().top : 0;
    let pending = restore;
    return () => {
        if (!pending) return;
        pending = false;
        if (window.location.hash !== hash || (document.activeElement !== document.body && document.activeElement !== target)) return;
        const replacement = document.getElementById(id);
        if (!replacement || !container.contains(replacement)) return;
        replacement.focus({ preventScroll: true });
        window.scrollBy(0, replacement.getBoundingClientRect().top - top);
    };
}

const isMenuOpen = (container: HTMLElement) =>
    container.querySelector<HTMLDetailsElement>(".site-menu")?.open ?? false;

// Loads the page's own code, then mounts it. Until then the server's HTML
// stays on screen and usable. Its state (an open menu, focus, scroll) is read
// just before the swap, since a visitor may have used it while the code loaded.
// Only the built gallery is hydrated; every other page replaces that HTML.
export async function mountApp(container: HTMLElement): Promise<ReactRoot> {
    const path = window.location.pathname;
    await stylesReady();
    let root: ReactRoot;
    if (path === "/actuators" && container.dataset.galleryPrerender === "true") {
        const { GalleryRoot } = await loadChunk(() => import("./GalleryRoot"));
        root = hydrateRoot(
            container,
            <StrictMode>
                <GalleryRoot menuOpen={isMenuOpen(container)} />
            </StrictMode>,
        );
    } else {
        const Page = await loadPage(path);
        const menuOpen = isMenuOpen(container);
        const restoreFragment = comparisonFragmentRestorer(container);
        root = createRoot(container);
        root.render(
            <StrictMode>
                <Root Page={Page} menuOpen={menuOpen} restoreFragment={restoreFragment} />
            </StrictMode>,
        );
    }
    prefetchPages();
    return root;
}
