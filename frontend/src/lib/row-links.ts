import { type SyntheticEvent, useEffect } from "react";

// Fold-out rows with an address of their own, such as /startups#saturn-robotics:
// each row is a <details> whose id is the fragment.

// Opens the row the address names, on load and whenever the fragment changes.
export function useRowLinks(rowSelector: string): void {
    useEffect(() => {
        const show = () => {
            const row = document.getElementById(window.location.hash.slice(1));
            if (!(row instanceof HTMLDetailsElement) || !row.matches(rowSelector)) return;
            row.open = true;
            row.scrollIntoView();
        };
        show();
        window.addEventListener("hashchange", show);
        return () => window.removeEventListener("hashchange", show);
    }, [rowSelector]);
}

// onToggle for a row: the address follows the row last opened, ready to copy.
// It replaces the history entry, so Back still leaves the page.
export function syncRowLink({ currentTarget: row }: SyntheticEvent<HTMLDetailsElement>): void {
    const { pathname, search, hash } = window.location;
    const own = `#${row.id}`;
    if (row.open === (hash === own)) return;
    window.history.replaceState(window.history.state, "", `${pathname}${search}${row.open ? own : ""}`);
}
