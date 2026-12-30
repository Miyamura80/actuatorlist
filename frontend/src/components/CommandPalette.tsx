import {
    type KeyboardEvent as ReactKeyboardEvent,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { loadChunk } from "../lib/chunk-reload";
import { navigate } from "../lib/router";
import { wrapTab } from "../lib/wrap-tab";
import { OPEN_PALETTE_EVENT } from "../lib/command-palette";
import type { Item } from "./palette-results";

type Results = typeof import("./palette-results");

// The catalog loads when the palette first opens. A failed load reloads the
// page once (an old tab after a deploy); after that the next open tries again.
let loading: Promise<Results> | undefined;
function loadResults(): Promise<Results> {
    loading ??= loadChunk(() => import("./palette-results")).catch((error: unknown) => {
        loading = undefined;
        throw error;
    });
    return loading;
}

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    // Each open starts from an empty query with the first row highlighted.
    const reset = () => {
        setQuery("");
        setActive(0);
    };
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    // Null until the catalog arrives; the input takes typing meanwhile.
    const [catalog, setCatalog] = useState<Results | null>(null);
    const results = useMemo(() => (open && catalog?.match(query)) || [], [open, catalog, query]);
    const Result = catalog?.PaletteResult;

    useEffect(() => {
        if (open && !catalog) loadResults().then(setCatalog, () => {});
    }, [open, catalog]);

    // Global shortcut: Cmd/Ctrl+K toggles the palette from anywhere. The
    // header's search icon opens it through OPEN_PALETTE_EVENT.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setOpen((v) => !v);
                reset();
            }
        };
        const onOpen = (e: Event) => {
            e.preventDefault();
            setOpen(true);
            reset();
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
        };
    }, []);

    // Focus the input each time the palette opens.
    useEffect(() => {
        if (!open) return;
        const id = requestAnimationFrame(() => inputRef.current?.focus());
        return () => cancelAnimationFrame(id);
    }, [open]);

    // Keep the active row scrolled into view during keyboard navigation.
    useEffect(() => {
        if (!open) return;
        const el = listRef.current?.children[active] as HTMLElement | undefined;
        el?.scrollIntoView({ block: "nearest" });
    }, [active, open]);

    const go = (it: Item | undefined) => {
        if (!it) return;
        setOpen(false);
        navigate(it.to);
    };

    const onInputKey = (e: ReactKeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            // Clamp to >= 0 so an ArrowDown on an empty result list cannot park
            // `active` at -1 and swallow the next Enter once results return.
            setActive((a) => Math.max(0, Math.min(a + 1, results.length - 1)));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            go(results[active]);
        }
    };

    // Escape is handled at the dialog level (below) so it closes the palette
    // whatever control inside has focus, not just the input.
    const onDialogKey = (e: ReactKeyboardEvent) => {
        if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
        }
        if (e.key === "Tab") wrapTab(e, e.currentTarget as HTMLElement);
    };

    if (!open) return null;
    return (
                <div
                    className="cmdk-scrim"
                    onClick={() => setOpen(false)}
                    role="presentation"
                >
                    <div
                        className="cmdk-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Search actuators and robots"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={onDialogKey}
                    >
                        <div className="cmdk-input-row">
                            <span className="cmdk-input-icon" aria-hidden="true">
                                ⌕
                            </span>
                            <input
                                ref={inputRef}
                                className="cmdk-input"
                                type="text"
                                placeholder="Search actuators and robots…"
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setActive(0);
                                }}
                                onKeyDown={onInputKey}
                                aria-label="Search query"
                                // biome-ignore lint/a11y/noAutofocus: focus is the whole point of a command palette
                                autoFocus
                            />
                            <kbd className="cmdk-esc">esc</kbd>
                        </div>

                        <ul className="cmdk-list" ref={listRef} aria-busy={!catalog}>
                            {Result && results.map((it, i) => (
                                <li key={it.key}>
                                    <button
                                        type="button"
                                        className="cmdk-item"
                                        data-active={i === active}
                                        onClick={() => go(it)}
                                        onMouseMove={() => setActive(i)}
                                    >
                                        <Result it={it} />
                                    </button>
                                </li>
                            ))}
                            {catalog && results.length === 0 && (
                                <li className="cmdk-empty">No matches for “{query}”.</li>
                            )}
                        </ul>

                        <div className="cmdk-foot">
                            <span>
                                <kbd>↑</kbd>
                                <kbd>↓</kbd> to navigate
                            </span>
                            <span>
                                <kbd>↵</kbd> to open
                            </span>
                            <span>
                                {catalog && `${results.length} result${results.length === 1 ? "" : "s"}`}
                            </span>
                        </div>
                    </div>
                </div>
    );
}
