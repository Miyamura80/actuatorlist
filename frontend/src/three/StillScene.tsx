import { type ReactNode, Suspense, useId, useRef } from "react";
import { CubeIcon, Poster } from "./kit-ui";
import { claimLive, hasWebGL, useInView, useLiveSlot } from "./support";
import "./three.css";

// A photograph of a scene that turns live on request, so a page that only
// shows it off never downloads three.js.
export function StillScene({ title, src, className, children }: {
    title: string;
    src: string;
    className?: string;
    // The live scene, drawn once the viewer asks for it.
    children: (visible: boolean) => ReactNode;
}) {
    const root = useRef<HTMLElement>(null);
    const key = `${src}:${useId()}`;
    const { visible } = useInView(root);
    const live = useLiveSlot(key, false);
    const poster = <Poster src={src} alt={title} eager />;
    return (
        <figure ref={root} className={`x3 x3-still${className ? ` ${className}` : ""}`} data-mode={live ? "live" : "poster"}>
            <div className="x3-stage">
                {live ? <Suspense fallback={poster}>{children(visible)}</Suspense> : poster}
                {!live && hasWebGL() && (
                    <button type="button" className="x3-wake" aria-label="Show in 3D" onClick={() => claimLive(key)}>
                        <CubeIcon />
                    </button>
                )}
            </div>
        </figure>
    );
}
