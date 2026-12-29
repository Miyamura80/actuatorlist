import { type RefObject, lazy, useEffect, useRef, useState } from "react";
import { nextSelection } from "../../../src/supply-chain/scenes/motion";
import type { PartSpec } from "../../../src/supply-chain/scenes/spec";
import { AssembledIcon, ExplodedIcon, posterUrl } from "./kit-ui";
import { SceneFrame } from "./SceneFrame";
import { useReducedMotion, useScrollProgress } from "./support";

const ExplodeCanvas = lazy(() => import("./scene/ExplodeCanvas"));

export interface ExplodeSceneProps {
    // Stable scene id: names the poster (/posters/<id>.webp).
    id: string;
    title: string;
    parts: PartSpec[];
    // Share of the explode by which each part lags the previous one.
    stagger?: number;
    // What moves the explode: the slider alone, or page scroll until the
    // viewer takes the slider.
    drive?: "slider" | "both";
    // Controlled selection; leave undefined to let the scene own it.
    selectedId?: string | null;
    onSelectPart?: (id: string | null) => void;
    // A part to light up from outside (hovering a Sankey node).
    highlightId?: string | null;
    className?: string;
}

function useWide(ref: RefObject<HTMLElement | null>): boolean {
    const [wide, setWide] = useState(true);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const check = () => setWide(el.clientWidth >= 640);
        check();
        if (typeof ResizeObserver !== "function") return;
        const ro = new ResizeObserver(check);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref]);
    return wide;
}

// An assembly that pulls apart along its axis. The resting page shows a
// poster; the WebGL chunk loads only when the scene scrolls into view and
// the browser has WebGL. Under reduced motion it sits at the exploded end
// state and only the slider moves it, instantly.
export function ExplodeScene(props: ExplodeSceneProps) {
    const { id, title, parts, stagger, drive = "slider" } = props;
    const root = useRef<HTMLElement>(null);
    const reduced = useReducedMotion();
    const wide = useWide(root);
    const [explode, setExplode] = useState(1);
    const [manual, setManual] = useState(false);
    useScrollProgress(root, !reduced && drive === "both" && !manual, setExplode);

    const [ownSelected, setOwnSelected] = useState<string | null>(null);
    const selectedId = props.selectedId !== undefined ? props.selectedId : ownSelected;
    const select = (next: string | null) => {
        setOwnSelected(next);
        props.onSelectPart?.(next);
    };
    const [hoverId, setHoverId] = useState<string | null>(null);
    const selected = parts.find((p) => p.id === selectedId);

    return (
        <SceneFrame
            title={title}
            poster={posterUrl(id)}
            wake="auto"
            className={props.className}
            frameRef={root}
            onKeyDown={(e) => {
                if (e.key === "Escape" && selectedId) select(null);
            }}
            bar={(live) => (
                <>
                    {live && (
                        <label className="x3-slider">
                            <AssembledIcon />
                            <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.01}
                                value={explode}
                                aria-label="Explode"
                                aria-valuetext={`${Math.round(explode * 100)}% exploded`}
                                onChange={(e) => {
                                    setManual(true);
                                    setExplode(Number(e.currentTarget.value));
                                }}
                            />
                            <ExplodedIcon />
                        </label>
                    )}
                    <div className="x3-parts" role="toolbar" aria-label="Parts">
                        {parts.map((p, i) => (
                            <button
                                key={p.id}
                                type="button"
                                className="x3-chip"
                                aria-pressed={p.id === selectedId}
                                aria-label={p.label}
                                title={p.label}
                                data-accent={p.accent ? "true" : undefined}
                                onClick={() => select(nextSelection(selectedId, p.id))}
                                onPointerEnter={() => setHoverId(p.id)}
                                onPointerLeave={() => setHoverId(null)}
                            >
                                {String(i + 1).padStart(2, "0")}
                            </button>
                        ))}
                    </div>
                    <output className="x3-readout" aria-live="polite">
                        {selected?.label ?? ""}
                    </output>
                </>
            )}
        >
            {({ visible, onReady }) => (
                <ExplodeCanvas
                    scene={{ id, title, parts, stagger }}
                    explode={explode}
                    instant={reduced}
                    visible={visible}
                    selectedId={selectedId}
                    hoverId={props.highlightId ?? hoverId}
                    labels={wide ? "all" : "selected"}
                    onSelect={select}
                    onHover={setHoverId}
                    onReady={onReady}
                />
            )}
        </SceneFrame>
    );
}
