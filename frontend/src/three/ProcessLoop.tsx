import { lazy, useState } from "react";
import type { ProcessLoopSpec } from "../../../src/supply-chain/scenes/spec";
import { PauseIcon, PlayIcon, posterUrl } from "./kit-ui";
import { SceneFrame } from "./SceneFrame";
import { useReducedMotion } from "./support";

const ProcessLoopCanvas = lazy(() => import("./scene/ProcessLoopCanvas"));

export interface ProcessLoopProps {
    loop: ProcessLoopSpec;
    className?: string;
}

// A looping manufacturing vignette (a press closing in a field, a mill
// spinning). Plays while on screen with a pause control; under reduced
// motion it holds the poster frame until the viewer presses play.
export function ProcessLoop({ loop, className }: ProcessLoopProps) {
    const reduced = useReducedMotion();
    const [playing, setPlaying] = useState<boolean | null>(null);
    const isPlaying = playing ?? !reduced;
    const [step, setStep] = useState(-1);
    const steps = loop.steps ?? [];

    return (
        <SceneFrame
            title={loop.title}
            poster={posterUrl(loop.id)}
            wake="auto"
            className={className ? `x3-loop ${className}` : "x3-loop"}
            bar={(live) => (
                <>
                    {live && (
                        <button
                            type="button"
                            className="x3-play"
                            aria-label={isPlaying ? "Pause" : "Play"}
                            aria-pressed={isPlaying}
                            onClick={() => setPlaying(!isPlaying)}
                        >
                            {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>
                    )}
                    {steps.length > 0 && (
                        <ol className="x3-steps">
                            {steps.map((s, i) => (
                                <li key={s.label} aria-current={live && i === step ? "step" : undefined}>
                                    {s.label}
                                </li>
                            ))}
                        </ol>
                    )}
                </>
            )}
        >
            {({ visible, onReady }) => (
                <ProcessLoopCanvas
                    loop={loop}
                    playing={isPlaying}
                    still={reduced && !playing}
                    visible={visible}
                    onStep={setStep}
                    onReady={onReady}
                />
            )}
        </SceneFrame>
    );
}
