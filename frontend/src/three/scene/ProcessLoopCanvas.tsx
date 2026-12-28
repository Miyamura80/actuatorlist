// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame } from "@react-three/fiber";
import { useContext, useMemo, useRef } from "react";
import { type Group, Vector3 } from "three";
import { activeStep, loopPhase, sampleTrack } from "../../../../src/supply-chain/scenes/motion";
import type { LoopActor, ProcessLoopSpec } from "../../../../src/supply-chain/scenes/spec";
import { loopPoints } from "../looks/bounds";
import { Rig } from "../looks/Rig";
import { StyledPart } from "../looks/StyledPart";
import { LOOKS, LookContext, type LookId } from "../looks/types";
import { ProceduralPart } from "../parts/Part";
import { FieldLines, Particles, PhaseContext, loopCorners } from "./fields";
import { type PartLook, type PartMaterials, applyLook } from "./look";
import { Frame, Stage } from "./Stage";

export interface ProcessLoopCanvasProps {
    loop: ProcessLoopSpec;
    playing: boolean;
    // Hold the poster frame; no clock.
    still: boolean;
    visible: boolean;
    onStep?: (index: number) => void;
    onReady?: () => void;
    look?: LookId;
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

// Loops whose glow is heat; everywhere else it is current or field.
const HOT_LOOPS = /sinter|harden|strip-casting|sma|tcp|diffusion|electrolysis/;

function Actor({ actor, heats }: { actor: LoopActor; heats: boolean }) {
    const styled = useContext(LookContext);
    const apply = useRef<((l: PartLook) => void) | null>(null);
    const group = useRef<Group>(null);
    const materials = useRef<PartMaterials | null>(null);
    const phase = useContext(PhaseContext);
    // Vessels the scene draws see-through so the work inside shows.
    const peak = useMemo(() => Math.max(...actor.track.map((k) => k.opacity ?? 0), actor.track.some((k) => k.opacity !== undefined) ? 0 : 1), [actor.track]);
    const ghost = peak > 0 && peak < 0.75;
    const look = useMemo(() => ({ accent: actor.accent }), [actor.accent]);
    useFrame(() => {
        const s = sampleTrack(actor.track, phase.current, actor.assembled);
        const g = group.current;
        if (!g) return;
        g.position.set(...s.position);
        g.rotation.set(...s.rotation);
        g.scale.setScalar(s.scale);
        apply.current?.({ glow: s.value, opacity: ghost && styled?.id !== "iso" ? s.opacity / peak : s.opacity });
        if (materials.current) applyLook(materials.current, { accent: actor.accent, glow: s.value, opacity: s.opacity });
    });
    return (
        <group ref={group}>
            {styled ? (
                <StyledPart shape={actor} label={actor.label} accent={actor.accent} heats={heats} ghost={ghost} look={styled} applyRef={apply} />
            ) : (
                <ProceduralPart shape={actor} look={look} materialsRef={materials} />
            )}
        </group>
    );
}

const VIEW = new Vector3(0.5, 0.42, 0.76);

// The live WebGL half of ProcessLoop: actors on keyframe tracks plus field
// line and particle helpers, all driven from one looping phase.
export default function ProcessLoopCanvas(props: ProcessLoopCanvasProps) {
    const { loop } = props;
    const phase = useRef(loop.posterAt ?? 0);
    const corners = useMemo(() => loopCorners(loop), [loop]);
    const outline = useMemo(() => [loopPoints(loop)], [loop]);
    const frame = props.look ? LOOKS[props.look] : undefined;
    const heats = HOT_LOOPS.test(loop.id);
    const content = (
        <>
                {loop.actors.map((a) => (
                    <Actor key={a.id} actor={a} heats={heats} />
                ))}
                {(loop.fields ?? []).map((f) => (
                    <FieldLines key={f.id} spec={f} still={props.still} />
                ))}
                {(loop.particles ?? []).map((p) => (
                    <Particles key={p.id} spec={p} />
                ))}
        </>
    );
    return (
        <Stage animate={!props.still && props.playing} visible={props.visible} onReady={props.onReady} look={frame}>
            <PhaseContext.Provider value={phase}>
                <Clock loop={loop} playing={props.playing} still={props.still} onStep={props.onStep} />
                {frame ? (
                    <Rig look={frame} dir={frame.loopDir} frames={outline} still={props.still || !props.playing}>
                        {content}
                    </Rig>
                ) : (
                    <>
                        <Frame corners={corners} dir={VIEW} margin={0.86} />
                        {content}
                    </>
                )}
            </PhaseContext.Provider>
        </Stage>
    );
}
