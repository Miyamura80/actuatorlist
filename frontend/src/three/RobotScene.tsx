import { Component, type ReactNode, Suspense, lazy, useId, useRef } from "react";
import type { RobotKind } from "../lib/robot-art";
import type { LookId } from "./looks/types";
import { claimLive, hasWebGL, useInView, useLiveSlot, useReducedMotion } from "./support";
import { CubeIcon } from "./kit-ui";
import "./three.css";

const RobotCanvas = lazy(() => import("./looks/RobotCanvas"));

// A model that fails to download leaves the frame empty, not the page broken.
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

// One of the three category robots in a 3D look.
export function RobotScene({ kind, title, look }: { kind: RobotKind; title: string; look: LookId }) {
    const root = useRef<HTMLElement>(null);
    const key = `robot-${kind}:${useId()}`;
    const reduced = useReducedMotion();
    const gl = hasWebGL();
    const { visible, seen } = useInView(root);
    const live = useLiveSlot(key, gl && seen);
    return (
        <figure ref={root} className="x3" data-mode={live ? "live" : "poster"} aria-label={title}>
            <div className="x3-stage">
                {live && (
                    <Quiet>
                    <Suspense fallback={null}>
                        <RobotCanvas kind={kind} look={look} still={reduced} visible={visible} portrait={kind === "humanoid"} />
                    </Suspense>
                    </Quiet>
                )}
                {!live && gl && (
                    <button type="button" className="x3-wake" aria-label={`Show ${title} in 3D`} onClick={() => claimLive(key)}>
                        <CubeIcon />
                    </button>
                )}
            </div>
        </figure>
    );
}
