import { Component, type KeyboardEvent, type ReactNode, type RefObject, Suspense, useId, useRef, useState } from "react";
import { CubeIcon, Poster } from "./kit-ui";
import { claimLive, hasWebGL, useInView, useLiveSlot, useReducedMotion } from "./support";
import "./three.css";

// A scene that throws, or whose code or model fails to download (a page left
// open across a deploy), must not take the page around it down.
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onError();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

// What the frame tells the scene inside it.
export interface FrameState {
    visible: boolean;
    reduced: boolean;
    onReady: () => void;
}

interface SceneFrameProps {
    // Names the figure for screen readers, as a poster and as a live scene.
    title: string;
    poster: string;
    // "auto" goes live when scrolled into view; "tap" waits to be asked, so a
    // page that only shows a scene off never downloads three.js.
    wake: "auto" | "tap";
    // Load the poster at once: it is on the first screen.
    eager?: boolean;
    className?: string;
    frameRef?: RefObject<HTMLElement | null>;
    onKeyDown?: (e: KeyboardEvent) => void;
    // Controls under the stage; told whether there is a live scene to drive.
    bar?: (live: boolean) => ReactNode;
    // The live scene, loaded lazily.
    children: (state: FrameState) => ReactNode;
}

// The frame around every 3D scene: a poster first, then the live scene while
// it holds the page's one WebGL slot, and the poster again if it fails.
export function SceneFrame({ title, poster: src, wake, eager, className, frameRef, onKeyDown, bar, children }: SceneFrameProps) {
    const own = useRef<HTMLElement>(null);
    const root = frameRef ?? own;
    const key = `${src}:${useId()}`;
    const reduced = useReducedMotion();
    const { visible, seen } = useInView(root);
    const [failed, setFailed] = useState(false);
    const [ready, setReady] = useState(false);
    const usable = hasWebGL() && !failed;
    const live = useLiveSlot(key, wake === "auto" && usable && seen) && usable;
    const poster = <Poster src={src} alt={title} eager={eager} />;
    return (
        <figure
            ref={root}
            className={className ? `x3 ${className}` : "x3"}
            data-mode={live ? "live" : "poster"}
            data-motion={reduced ? "reduced" : "full"}
            data-ready={live && ready ? "true" : "false"}
            aria-label={title}
            onKeyDown={onKeyDown}
        >
            <div className="x3-stage">
                {live ? (
                    <SceneBoundary onError={() => setFailed(true)}>
                        <Suspense fallback={poster}>{children({ visible, reduced, onReady: () => setReady(true) })}</Suspense>
                    </SceneBoundary>
                ) : (
                    poster
                )}
                {!live && usable && (
                    <button type="button" className="x3-wake" aria-label={`Show ${title} in 3D`} onClick={() => claimLive(key)}>
                        <CubeIcon />
                    </button>
                )}
            </div>
            {bar && <div className="x3-bar">{bar(live)}</div>}
        </figure>
    );
}
