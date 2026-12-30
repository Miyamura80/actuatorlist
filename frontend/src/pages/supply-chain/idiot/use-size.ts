import { useCallback, useState } from "react";

// The width and height of an element, kept up to date.
export function useSize(fallback: { width: number; height: number }) {
    const [size, setSize] = useState(fallback);
    const ref = useCallback((el: HTMLElement | null) => {
        if (!el) return;
        const read = () => {
            const width = el.clientWidth;
            const height = el.clientHeight;
            if (width > 0) setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
        };
        read();
        if (typeof ResizeObserver !== "function") return;
        const watch = new ResizeObserver(read);
        watch.observe(el);
        return () => watch.disconnect();
    }, []);
    return [ref, size] as const;
}
