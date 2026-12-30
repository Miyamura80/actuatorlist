import { type PointerEvent, useEffect, useRef } from "react";
import type { Band } from "../../../../../src/supply-chain/idiot";
import type { Tile } from "./tiles";

// Draws tiles on a canvas and moves each one from the scene before to the
// scene now. The words and numbers around it are HTML, so the canvas itself
// only needs one label.

export const BAND_COLOR: Record<Band, string> = {
    metal: "#c3fffd",
    lost: "#ff6b9a",
    chips: "#51cf66",
    profit: "#9775fa",
    unknown: "#6b7476",
};

const TRAVEL_MS = 900;
const STAGGER_MS = 700;

interface Look {
    x: number;
    y: number;
    size: number;
    rgb: [number, number, number];
    // 1 filled, 0 outline only.
    fill: number;
    alpha: number;
    delay: number;
}

const rgbOf = (hex: string): [number, number, number] => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
];
const RGB = Object.fromEntries(
    Object.entries(BAND_COLOR).map(([k, v]) => [k, rgbOf(v)]),
) as Record<Band, [number, number, number]>;
const PLAIN_RGB = rgbOf("#4a5153");

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - (1 - t) ** 3;

function blend(a: Look, b: Look, t: number): Look {
    return {
        x: mix(a.x, b.x, t),
        y: mix(a.y, b.y, t),
        size: mix(a.size, b.size, t),
        rgb: [mix(a.rgb[0], b.rgb[0], t), mix(a.rgb[1], b.rgb[1], t), mix(a.rgb[2], b.rgb[2], t)],
        fill: mix(a.fill, b.fill, t),
        alpha: mix(a.alpha, b.alpha, t),
        delay: b.delay,
    };
}

function draw(ctx: CanvasRenderingContext2D, looks: Iterable<Look>, w: number, h: number) {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (const l of looks) {
        if (l.alpha < 0.02) continue;
        const [r, g, b] = l.rgb.map(Math.round);
        if (l.fill > 0.02) {
            ctx.fillStyle = `rgba(${r},${g},${b},${l.alpha * l.fill})`;
            ctx.fillRect(l.x, l.y, l.size, l.size);
        }
        if (l.fill < 0.98) {
            ctx.strokeStyle = `rgba(${r},${g},${b},${l.alpha * (1 - l.fill)})`;
            ctx.strokeRect(l.x + 0.5, l.y + 0.5, Math.max(1, l.size - 1), Math.max(1, l.size - 1));
        }
    }
}

export const reducedMotion = () =>
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function TileField({ tiles, width, height, label, coloured = true, onHover }: {
    tiles: readonly Tile[];
    width: number;
    height: number;
    label: string;
    // Off: every tile but the metal is the same plain grey.
    coloured?: boolean;
    onHover?: (tile: Tile | null) => void;
}) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const looks = useRef(new Map<string, Look>());
    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext?.("2d");
        if (!el || !ctx || width <= 0) return;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        el.width = Math.round(width * dpr);
        el.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const rows = Math.max(1, ...tiles.map((t) => t.row));
        const from = new Map(looks.current);
        const to = new Map<string, Look>();
        for (const t of tiles) {
            const plain = !coloured && t.band !== "metal";
            const look: Look = {
                x: t.x,
                y: t.y,
                size: t.size,
                rgb: plain ? PLAIN_RGB : RGB[t.band],
                fill: coloured && t.band === "unknown" ? 0 : 1,
                alpha: 1,
                delay: (t.row / rows) * STAGGER_MS,
            };
            to.set(t.key, look);
            // A tile that was not there falls in from above.
            if (!from.has(t.key)) from.set(t.key, { ...look, y: t.y - 90, alpha: 0 });
        }
        for (const [key, look] of from)
            if (!to.has(key)) to.set(key, { ...look, y: look.y - 40, alpha: 0, delay: 0 });

        const still = reducedMotion();
        const start = performance.now();
        let frame = 0;
        const tick = (now: number) => {
            const elapsed = still ? Number.POSITIVE_INFINITY : now - start;
            for (const [key, end] of to) {
                const begin = from.get(key) ?? end;
                const t = Math.min(1, Math.max(0, (elapsed - end.delay) / TRAVEL_MS));
                looks.current.set(key, t >= 1 ? end : blend(begin, end, ease(t)));
            }
            draw(ctx, looks.current.values(), width, height);
            if (elapsed < TRAVEL_MS + STAGGER_MS) frame = requestAnimationFrame(tick);
            else for (const [key, look] of looks.current) if (look.alpha < 0.02) looks.current.delete(key);
        };
        tick(start);
        return () => cancelAnimationFrame(frame);
    }, [tiles, width, height, coloured]);

    const move = (e: PointerEvent<HTMLCanvasElement>) => {
        if (!onHover) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        onHover(tiles.find((t) => x >= t.x && x <= t.x + t.size + 2 && y >= t.y && y <= t.y + t.size + 2) ?? null);
    };
    return <canvas className="ix-canvas" ref={canvas} role="img" aria-label={label}
        style={{ width, height }} onPointerMove={onHover ? move : undefined}
        onPointerLeave={onHover ? () => onHover(null) : undefined} />;
}
