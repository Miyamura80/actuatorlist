import { type ReactNode, useEffect, useRef } from "react";
import { wrapTab } from "../../lib/wrap-tab";
import { CopyLinkButton } from "../CopyLinkButton";
import { Fold } from "./Fold";

// The panel this one was opened from, for a panel that takes its place.
export interface DrawerBack {
    label: string;
    onClick: () => void;
}

interface Props {
    // What the panel shows; focus moves in again when it changes.
    id: string;
    name: string;
    chip: { label: string; hue: number };
    maker: ReactNode;
    // Path the copy button puts on the clipboard.
    path: string;
    onClose: () => void;
    back?: DrawerBack;
    // Takes the place of another panel, so it does not slide in again.
    still?: boolean;
    // Address of the link inside to focus first, when coming back to it.
    focusHref?: string;
    children: ReactNode;
}

// The side panel shell: slides in over a scrim, closes on Escape, the button or
// a click outside, and hands focus back to whatever opened it.
export function Drawer({ id, name, chip, maker, path, onClose, back, still, focusHref, children }: Props) {
    const panelRef = useRef<HTMLElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const latest = useRef({ onClose, focusHref });
    useEffect(() => {
        latest.current = { onClose, focusHref };
    });
    // biome-ignore lint/correctness/useExhaustiveDependencies: id is the trigger; a new part takes focus again.
    useEffect(() => {
        const opener = document.activeElement;
        const links = [...(panelRef.current?.querySelectorAll("a") ?? [])];
        const link = links.find((a) => a.getAttribute("href") === latest.current.focusHref);
        if (link) link.focus();
        else closeRef.current?.focus({ preventScroll: true });
        const onKey = (e: KeyboardEvent) => {
            // Search, opened on top, takes its own Escape and Tab.
            if (e.defaultPrevented) return;
            if (e.key === "Escape") latest.current.onClose();
            if (e.key === "Tab" && panelRef.current) wrapTab(e, panelRef.current);
        };
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
        };
    }, [id]);
    return (
        <div className="drawer-scrim" data-still={still || undefined} onClick={onClose}>
            <aside ref={panelRef} className="drawer" role="dialog" aria-modal="true" aria-label={`${name} details`} onClick={(e) => e.stopPropagation()}>
                {back && (
                    <button type="button" className="drawer-back" onClick={back.onClick} aria-label={`Back to ${back.label}`}>
                        ← {back.label}
                    </button>
                )}
                <header className="drawer-head">
                    <div>
                        <span className="cat-chip" style={{ ["--hue" as string]: String(chip.hue) }}>{chip.label}</span>
                        <h2>{name}</h2>
                        <p className="drawer-brand with-logo">{maker}</p>
                    </div>
                    <div className="drawer-head-actions">
                        <CopyLinkButton path={path} label={`Copy link to ${name}`} />
                        <button ref={closeRef} type="button" className="drawer-close" onClick={onClose} aria-label="Close">
                            {"×"}
                        </button>
                    </div>
                </header>
                {children}
            </aside>
        </div>
    );
}

// Where the figures come from, folded behind their count.
export function SourcesFold({ sources }: { sources: string[] }) {
    if (sources.length === 0) return null;
    return (
        <Fold title="Sources" count={sources.length} className="drawer-sources">
            <ol>
                {sources.map((s) => (
                    <li key={s}>
                        <a href={s} target="_blank" rel="noopener noreferrer">
                            {new URL(s).hostname.replace(/^www\./, "")}
                        </a>
                    </li>
                ))}
            </ol>
        </Fold>
    );
}
