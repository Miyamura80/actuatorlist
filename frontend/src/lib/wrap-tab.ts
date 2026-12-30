const STOPS = 'a[href], button:not(:disabled), input, select, textarea, summary, [tabindex="0"]';

// Keeps Tab inside a dialog, wrapping at both ends: a scrim hides the page
// behind from the mouse only. Focus in another dialog on top is left be.
export function wrapTab(e: Pick<KeyboardEvent, "shiftKey" | "preventDefault">, dialog: HTMLElement): void {
    const at = document.activeElement;
    const inside = dialog.contains(at);
    if (!inside && at?.closest('[role="dialog"]')) return;
    const stops = [...dialog.querySelectorAll<HTMLElement>(STOPS)].filter(
        (el) => el.matches("summary") || !el.closest("details:not([open])"),
    );
    const [from, to] = e.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
    if (inside && at !== from) return;
    e.preventDefault();
    to?.focus();
}
