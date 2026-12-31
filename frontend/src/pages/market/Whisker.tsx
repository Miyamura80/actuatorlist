import type { CSSProperties } from "react";
import { type RangePoint, formatCount } from "../../../../src/market";
import { Refs } from "./sources";

// An error bar from the lowest to the highest forecast, one dot per publisher.
// Dots can sit a few pixels apart, so the whole bar is the target.
export function Whisker({ label, points, base, scale, hue, at, text, active, onPick }: { label: string; points: readonly RangePoint[]; base: number; scale: number; hue: string; at: string; text: (v: number) => string; active: boolean; onPick: () => void }) {
    const y = (p: RangePoint) => p.amount * scale;
    const low = points[0] as RangePoint;
    const high = points.at(-1) as RangePoint;
    return (
        <button
            type="button"
            className="ma-whisker"
            aria-pressed={active}
            aria-label={`${label}: ${points.length} forecasts, ${text(low.amount)} to ${text(high.amount)}`}
            style={{ left: at, "--from": `${base + y(low)}px`, "--span": `${y(high) - y(low)}px`, "--hue": hue } as CSSProperties}
            onClick={onPick}
            onFocus={onPick}
            onPointerEnter={(e) => e.pointerType === "mouse" && onPick()}
        >
            {points.map((p) => (
                <i key={p.publisher} style={{ bottom: y(p) - y(low) }} />
            ))}
        </button>
    );
}

// Who forecast what, for the error bar being pointed at.
export function Forecasters({ label, points, text }: { label: string; points: readonly RangePoint[]; text: (v: number) => string }) {
    return (
        <div className="ma-who" aria-live="polite">
            <h4>{label}, by forecaster</h4>
            <ul>
                {points.map((p) => (
                    <li key={p.publisher}>
                        <span>{p.publisher}</span>
                        <b>{text(p.amount)}</b>
                        <small>
                            {formatCount(p.robots)} robots{p.year === 2030 ? "" : `, ${p.year}`}
                            <Refs ids={p.sources} />
                        </small>
                    </li>
                ))}
            </ul>
        </div>
    );
}
