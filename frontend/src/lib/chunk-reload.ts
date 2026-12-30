// A tab left open across a deploy asks for chunks the server no longer has
// (their names carry a hash). One full reload fetches the new build.

const KEY = "actuatorlist:chunk-reload";

// This page of this build: the entry script's name changes with every build.
function attempt(): string {
    const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? "";
    return `${entry} ${window.location.pathname}`;
}

// Reloads once per page and build in this tab, so a chunk that stays missing
// can never loop. False when it did not reload.
function reloadOnce(): boolean {
    // Offline, a reload would swap a readable page for the browser's error page.
    if (!navigator.onLine) return false;
    try {
        const seen: string[] = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]");
        if (seen.includes(attempt())) return false;
        window.sessionStorage.setItem(KEY, JSON.stringify([...seen, attempt()]));
    } catch {
        // Without storage there is no guard against a loop.
        return false;
    }
    window.location.reload();
    return true;
}

// Runs a dynamic import; if it fails, reloads the page at its current address.
// The promise then stays pending until the page goes away. If the page has
// already been reloaded for this, it rejects as the import did.
export function loadChunk<T>(load: () => Promise<T>): Promise<T> {
    return load().catch((error: unknown) => {
        if (reloadOnce()) return new Promise<T>(() => {});
        throw error;
    });
}
