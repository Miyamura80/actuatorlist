// The server sends a page with only the CSS its first view uses and lets the
// full stylesheets follow (src/server/agent/html/page-css.ts). React can draw
// anything, so it waits for them. A stylesheet that fails does not hold it
// up; the link marks a failure that came before this ran.
export function stylesReady(): Promise<unknown> {
    const links = document.querySelectorAll<HTMLLinkElement>("link[data-page-css]");
    return Promise.all(
        [...links].map(
            (link) =>
                new Promise<void>((resolve) => {
                    if (link.sheet || "failed" in link.dataset) return resolve();
                    link.addEventListener("load", () => {
                        if (link.sheet) resolve();
                    });
                    link.addEventListener("error", () => resolve());
                }),
        ),
    );
}
