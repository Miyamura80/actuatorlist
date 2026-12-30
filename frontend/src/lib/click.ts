import type { MouseEvent } from "react";

// Left button, no modifier: anything else belongs to the browser, so a real
// link still opens in a new tab.
export const isPlainClick = (e: MouseEvent) =>
    e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

// Lets a whole row or card act as its [data-panel-link] for the mouse. Clicks
// on its own controls, and drags that select text, are left alone. The link
// takes focus, so closing the panel comes back to it.
export function clickThrough(e: MouseEvent<HTMLElement>): void {
    if (!isPlainClick(e) || window.getSelection()?.toString()) return;
    if ((e.target as Element).closest("a, button, details")) return;
    const link = e.currentTarget.querySelector<HTMLElement>("[data-panel-link]");
    link?.focus({ preventScroll: true });
    link?.click();
}
