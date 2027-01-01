import { useEffect, useRef } from "react";
import type { Actuator } from "../types";
import { CATEGORY_MAP } from "../types";
import { colorForBrand } from "../lib/brands";
import { isLinear } from "../lib/columns";
import { useImage } from "../lib/use-image";
import { LinearThumb } from "./LinearThumb";

interface Props {
    actuator: Actuator;
    className?: string;
}

// Deterministic small hash so every actuator gets a stable, distinct render
// without shipping real product photography (which we don't have rights to).
function hash(s: string): number {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

// Short radial strokes evenly spaced around the centre. One path, not an element
// per stroke: a table of these had a thousand of them.
function ticks(count: number, from: number, to: number): string {
    return Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const at = (r: number) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
        return `M${at(from)}L${at(to)}`;
    }).join("");
}

// A stylised actuator seen end-on, drawn in the brand's thin-cyan-on-black
// line style. Detail counts (slots, bolts, gear teeth) vary per actuator so
// the catalog reads as a set of distinct parts rather than one repeated icon.
export function ActuatorThumb({ actuator, className }: Props) {
    const photo = useImage(actuator.image_url);
    const onError = photo?.onError;
    const element = useRef<HTMLImageElement>(null);
    useEffect(() => {
        // A prerendered image can finish with an error before React attaches
        // onError. Check after hydration, never alter the matching initial tree.
        const image = element.current;
        if (
            image?.closest('[data-gallery-prerender="true"]') &&
            image.complete &&
            image.naturalWidth === 0
        ) {
            onError?.();
        }
    }, [onError]);

    // Prefer a real product photo when we have one; otherwise fall through to
    // the deterministic schematic below so every part still renders. A photo
    // that fails to load (e.g. a rotated or 404'd URL) also falls through
    // rather than leaving a broken-image icon.
    if (photo) {
        // Own class rather than the SVG's: the schematic gets its height from a
        // square viewBox, but an <img> needs an explicit aspect-ratio or the
        // thumb box collapses to zero height.
        return (
            <img
                ref={element}
                {...photo}
                className="actuator-photo"
                alt={`${actuator.name} product photo`}
                loading="lazy"
                decoding="async"
            />
        );
    }

    const h = hash(actuator.id);
    const cat = CATEGORY_MAP[actuator.category];
    const hue = cat?.hue ?? 200;
    const accent = `hsl(${hue} 70% 68%)`;
    if (isLinear(actuator)) return <LinearThumb actuator={actuator} accent={accent} className={className} />;
    const brand = colorForBrand(actuator.brand);

    const cx = 100;
    const cy = 100;
    const bolts = 4 + (h % 3) * 2; // 4, 6 or 8
    const slots = 16 + (h % 6) * 2; // 16..26
    const geared =
        actuator.category === "harmonic_precision" ||
        actuator.category === "cycloidal_premium";
    const teeth = 40 + (h % 8) * 4;
    const hubR = 15 + (h % 5);

    const boltHoles = Array.from({ length: bolts }, (_, i) => {
        const a = (i / bolts) * Math.PI * 2 - Math.PI / 2;
        return (
            <circle
                key={`b${i}`}
                cx={cx + 74 * Math.cos(a)}
                cy={cy + 74 * Math.sin(a)}
                r="4"
                fill="var(--black)"
                stroke="var(--cyan)"
                strokeWidth="1.6"
            />
        );
    });

    return (
        <svg
            viewBox="0 0 200 200"
            className={className}
            role="img"
            aria-label={`${actuator.name} render`}
            preserveAspectRatio="xMidYMid meet"
        >
            <defs>
                <radialGradient id={`glow-${h}`} cx="50%" cy="42%" r="60%">
                    <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
                    <stop offset="70%" stopColor="var(--black)" stopOpacity="0" />
                </radialGradient>
            </defs>
            <rect x="0" y="0" width="200" height="200" fill={`url(#glow-${h})`} />

            {/* Housing shell */}
            <circle
                cx={cx}
                cy={cy}
                r="84"
                fill="none"
                stroke="var(--line-strong)"
                strokeWidth="1"
            />
            <circle cx={cx} cy={cy} r="80" fill="none" stroke="var(--cyan)" strokeWidth="2.4" />
            {boltHoles}

            {/* Stator ring + slots */}
            <circle cx={cx} cy={cy} r="58" fill="none" stroke="var(--cyan)" strokeWidth="1.4" />
            <circle cx={cx} cy={cy} r="44" fill="none" stroke="var(--cyan)" strokeWidth="1.4" />
            <path d={ticks(slots, 46, 56)} stroke="var(--cyan)" strokeWidth="1.4" opacity="0.55" />

            {/* Gear / rotor ring */}
            <circle cx={cx} cy={cy} r="34" fill="none" stroke={accent} strokeWidth="1.6" />
            {geared && <path d={ticks(teeth, 30, 34)} stroke={accent} strokeWidth="1.2" opacity="0.8" />}

            {/* Hub + keyed output shaft */}
            <circle
                cx={cx}
                cy={cy}
                r={hubR}
                fill="var(--panel-2)"
                stroke="var(--cyan)"
                strokeWidth="2.2"
            />
            <circle cx={cx} cy={cy} r="4.5" fill={brand} />
            <rect
                x={cx - 5}
                y={cy - 5}
                width="10"
                height="10"
                fill="none"
                stroke={brand}
                strokeWidth="1.6"
            />
        </svg>
    );
}
