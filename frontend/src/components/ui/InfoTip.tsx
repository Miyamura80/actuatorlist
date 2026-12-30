import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import "./info-tip.css";

// Space kept between the popup and the screen edge.
const EDGE = 12;
const MAX_WIDTH = 320;
// With less room than this below the icon, open towards the larger side.
const ROOMY = 420;
// One arrow key press, about two lines of text.
const LINE = 40;

const MARKS = {
    info: (
        <>
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 7.2v4M8 4.6v.1" />
        </>
    ),
    asterisk: <path d="M8 3v10M3.67 5.5l8.66 5M12.33 5.5l-8.66 5" />,
};

// A muted icon that holds the explanation of the heading or chart beside it:
// an "i", or an asterisk when the text is a footnote, such as what was left out.
// Opens on hover, keyboard focus, click and tap; closes on Escape, an outside
// tap or a second press. Put it next to a heading, never inside one, and keep
// links out of it: the text is read out as the button's description.
export function InfoTip({ label, mark = "info", children }: {
    // Accessible name, e.g. "About humanoid shipments".
    label: string;
    mark?: keyof typeof MARKS;
    children: ReactNode;
}) {
    const id = useId();
    const root = useRef<HTMLSpanElement>(null);
    const text = useRef<HTMLSpanElement>(null);
    // A pointer press also focuses the button; only keyboard focus opens it.
    const pressing = useRef(false);
    // Keyboard focus holds the text open while a mouse passes over it.
    const focused = useRef(false);
    // "hover" closes when the pointer or focus leaves; "pinned" was pressed.
    const [open, setOpen] = useState<"hover" | "pinned" | null>(null);
    const [place, setPlace] = useState<CSSProperties>({});
    const [maxHeight, setMaxHeight] = useState<number>();

    // Measured as it opens, so the popup stays on screen at any width.
    const show = (how: "hover" | "pinned") => {
        const box = root.current?.getBoundingClientRect();
        if (box && !open) {
            const screen = document.documentElement.clientWidth;
            const width = Math.min(MAX_WIDTH, screen - 2 * EDGE);
            const centred = box.left + box.width / 2 - width / 2;
            const left = Math.max(EDGE, Math.min(centred, screen - width - EDGE));
            const below = window.innerHeight - box.bottom;
            const up = below < ROOMY && box.top > below;
            setMaxHeight((up ? box.top : below) - 2 * EDGE);
            setPlace({ width, left: left - box.left, ...(up ? { bottom: "100%" } : { top: "100%" }) });
        }
        setOpen((o) => (o === "pinned" ? o : how));
    };

    // Focus stays on the icon, so its arrow keys scroll text taller than the
    // popup; otherwise they scroll the page as usual.
    const onScrollKey = (e: ReactKeyboardEvent) => {
        const el = text.current;
        if (!open || !el || el.scrollHeight <= el.clientHeight) return;
        const page = el.clientHeight * 0.8;
        const by = { ArrowDown: LINE, ArrowUp: -LINE, PageDown: page, PageUp: -page, Home: -el.scrollHeight, End: el.scrollHeight }[e.key];
        if (by === undefined) return;
        e.preventDefault();
        el.scrollTop += by;
    };

    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(null);
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
        const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && close();
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        window.addEventListener("resize", close);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
            window.removeEventListener("resize", close);
        };
    }, [open]);

    return (
        <span
            className="info-tip"
            ref={root}
            onBlur={(e) => {
                // Pressing the text to select it keeps it open.
                if (root.current?.contains(e.relatedTarget)) return;
                pressing.current = false;
                focused.current = false;
                setOpen(null);
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && show("hover")}
            onPointerLeave={(e) => e.pointerType === "mouse" && !focused.current && setOpen((o) => (o === "hover" ? null : o))}
        >
            <button
                type="button"
                aria-label={label}
                aria-expanded={open !== null}
                aria-describedby={id}
                onPointerDown={() => {
                    pressing.current = true;
                }}
                onFocus={() => {
                    if (pressing.current) return;
                    focused.current = true;
                    show("hover");
                }}
                onKeyDown={onScrollKey}
                onClick={() => {
                    pressing.current = false;
                    if (open === "pinned") setOpen(null);
                    else show("pinned");
                }}
            >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                    {MARKS[mark]}
                </svg>
            </button>
            <span className="info-tip-pop" style={place} hidden={open === null}>
                <span className="info-tip-text" role="tooltip" id={id} ref={text} tabIndex={-1} style={{ maxHeight }}>
                    {children}
                </span>
            </span>
        </span>
    );
}
