import { useCallback, useState } from "react";

// True once the element has been on screen, so a picture can play as the
// reader reaches it. Without IntersectionObserver it is true at once.
export function useSeen(share = 0.35) {
    const [seen, setSeen] = useState(false);
    const ref = useCallback((el: HTMLElement | null) => {
        if (!el) return;
        if (typeof IntersectionObserver !== "function") {
            setSeen(true);
            return;
        }
        const watch = new IntersectionObserver((entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            setSeen(true);
            watch.disconnect();
        }, { threshold: share });
        watch.observe(el);
        return () => watch.disconnect();
    }, [share]);
    return [ref, seen] as const;
}
