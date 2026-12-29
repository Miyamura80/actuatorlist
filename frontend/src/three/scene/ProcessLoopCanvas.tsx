// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame } from "@react-three/fiber";
import { useContext, useMemo, useRef } from "react";
import type { Group } from "three";
import { activeStep, loopPhase, sampleTrack } from "../../../../src/supply-chain/scenes/motion";
import type { LoopActor, ProcessLoopSpec } from "../../../../src/supply-chain/scenes/spec";
import { loopPoints } from "../looks/bounds";
import { Rig } from "../looks/Rig";
import { StyledPart } from "../looks/StyledPart";
import type { PartLook } from "../looks/skins";
import { STUDIO } from "../looks/types";
import { FieldLines, Particles, PhaseContext } from "./fields";
import { Stage } from "./Stage";

export interface ProcessLoopCanvasProps {
    loop: ProcessLoopSpec;
    playing: boolean;
    // Hold the poster frame; no clock.
    still: boolean;
    visible: boolean;
    onStep?: (index: number) => void;
    onReady?: () => void;
}

function Clock({ loop, playing, still, onStep }: Pick<ProcessLoopCanvasProps, "loop" | "playing" | "still" | "onStep">) {
    const phase = useContext(PhaseContext);
    const seconds = useRef((loop.posterAt ?? 0) * loop.duration);
    const step = useRef(-2);
    useFrame((_, dt) => {
        if (!still && playing) seconds.current += Math.min(dt, 0.1);
        phase.current = still ? (loop.posterAt ?? 0.5) : loopPhase(seconds.current, loop.duration);
        const s = activeStep(loop.steps, phase.current);
        if (s !== step.current) {
            step.current = s;
            onStep?.(s);
        }
    }, -2);
    return null;
}

function Actor({ actor }: { actor: LoopActor }) {
    const apply = useRef<((l: PartLook) => void) | null>(null);
    const group = useRef<Group>(null);
    const phase = useContext(PhaseContext);
    // Vessels the scene draws see-through so the work inside shows.
    const peak = useMemo(() => Math.max(...actor.track.map((k) => k.opacity ?? 0), actor.track.some((k) => k.opacity !== undefined) ? 0 : 1), [actor.track]);
    const ghost = peak > 0 && peak < 0.75;
    useFrame(() => {
        const s = sampleTrack(actor.track, phase.current, actor.assembled);
        const g = group.current;
        if (!g) return;
        g.position.set(...s.position);
        g.rotation.set(...s.rotation);
        g.scale.setScalar(s.scale);
        apply.current?.({ glow: s.value, opacity: ghost ? s.opacity / peak : s.opacity });
    });
    return (
        <group ref={group}>
            <StyledPart shape={actor} accent={actor.accent} ghost={ghost} applyRef={apply} />
        </group>
    );
}

const VIEW: [number, number, number] = [0.5, 0.42, 0.76];

// The live WebGL half of ProcessLoop: actors on keyframe tracks plus field
// line and particle helpers, all driven from one looping phase.
export default function ProcessLoopCanvas(props: ProcessLoopCanvasProps) {
    const { loop } = props;
    const phase = useRef(loop.posterAt ?? 0);
    const outline = useMemo(() => [loopPoints(loop)], [loop]);
    const moving = !props.still && props.playing;
    return (
        <Stage animate={moving} visible={props.visible} onReady={props.onReady}>
            <PhaseContext.Provider value={phase}>
                <Clock loop={loop} playing={props.playing} still={props.still} onStep={props.onStep} />
                <Rig look={STUDIO} dir={VIEW} frames={outline} moving={moving}>
                    {loop.actors.map((a) => (
                        <Actor key={a.id} actor={a} />
                    ))}
                    {(loop.fields ?? []).map((f) => (
                        <FieldLines key={f.id} spec={f} still={props.still} />
                    ))}
                    {(loop.particles ?? []).map((p) => (
                        <Particles key={p.id} spec={p} still={!moving} />
                    ))}
                </Rig>
            </PhaseContext.Provider>
        </Stage>
    );
}
