// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { Html } from "@react-three/drei";
import { type ThreeElements, useFrame, useThree } from "@react-three/fiber";
import { createContext, type RefObject, useContext, useEffect, useMemo, useRef } from "react";
import { Euler, type Group } from "three";
import {
    explodedPosition,
    nextSelection,
    partExtent,
    partProgress,
} from "../../../../src/supply-chain/scenes/motion";
import type { ExplodeSceneSpec, PartSpec, Vec3 } from "../../../../src/supply-chain/scenes/spec";
import { explodePoints } from "../looks/bounds";
import { Rig } from "../looks/Rig";
import { StyledPart } from "../looks/StyledPart";
import type { PartLook, PartState } from "../looks/skins";
import { STUDIO } from "../looks/types";
import { Stage } from "./Stage";

export interface ExplodeCanvasProps {
    scene: ExplodeSceneSpec;
    // Target explode, 0 (assembled) .. 1 (fully exploded).
    explode: number;
    // Jump to the target instead of easing towards it.
    instant: boolean;
    visible: boolean;
    selectedId?: string | null;
    hoverId?: string | null;
    labels: "all" | "selected";
    // Without these the parts take no pointer: a scene only to look at.
    onSelect?: (id: string | null) => void;
    onHover?: (id: string | null) => void;
    onReady?: () => void;
}

type Layout = "wide" | "tall";

// Wide frames lay the assembly axis left to right; tall ones stand it up.
const ROOT_ROTATION: Record<Layout, Euler> = {
    wide: new Euler(0, Math.PI / 2, 0),
    tall: new Euler(-Math.PI / 2, 0, 0),
};
// Camera directions. Constants, because a new array would refit the camera
// and undo the viewer's own turn of the model.
const VIEW_DIR: Record<Layout, [number, number, number]> = {
    wide: [0.62, 0.36, 0.78],
    tall: [0.62, 0.42, 0.66],
};

const ExplodeContext = createContext<RefObject<number>>({ current: 0 });

function ExplodeDriver({ target, instant }: { target: number; instant: boolean }) {
    const current = useContext(ExplodeContext);
    const invalidate = useThree((s) => s.invalidate);
    useEffect(() => {
        if (instant) current.current = target;
        invalidate();
    }, [target, instant, current, invalidate]);
    useFrame((_, dt) => {
        const gap = target - current.current;
        if (Math.abs(gap) < 1e-4) {
            current.current = target;
            return;
        }
        current.current += gap * Math.min(1, dt * 5);
        invalidate();
    });
    return null;
}

function stateOf(id: string, selectedId: string | null, hoverId: string | null): PartState {
    if (id === selectedId) return "selected";
    if (id === hoverId) return "hover";
    if (selectedId) return "dim";
    return "rest";
}

type PartPointer = Pick<ThreeElements["group"], "onClick" | "onPointerOver" | "onPointerOut">;

function partPointer(id: string, select: (id: string) => void, hover?: (id: string | null) => void): PartPointer {
    return {
        onClick: (e) => {
            if (e.delta > 4) return;
            e.stopPropagation();
            select(id);
        },
        onPointerOver: (e) => {
            e.stopPropagation();
            hover?.(id);
            document.body.style.cursor = "pointer";
        },
        onPointerOut: () => {
            hover?.(null);
            document.body.style.cursor = "";
        },
    };
}

interface PartNodeProps {
    spec: PartSpec;
    index: number;
    count: number;
    stagger: number;
    layout: Layout;
    state: PartState;
    showLabel: "always" | "exploded" | "never";
    // Number only: narrow frames, where the name sits in the readout below.
    compact: boolean;
    // Pointer handlers for a part that can be picked.
    pointer?: PartPointer;
}

function PartNode({ spec, index, count, stagger, layout, state, showLabel, compact, pointer }: PartNodeProps) {
    const group = useRef<Group>(null);
    const tag = useRef<HTMLDivElement>(null);
    const explode = useContext(ExplodeContext);
    const look = useMemo<PartLook>(() => ({ state }), [state]);
    const { r } = partExtent(spec);
    // Alternate callouts above and below the axis, two leader lengths deep.
    const side = index % 2 === 0 ? 1 : -1;
    const lead = index % 4 < 2 ? 26 : 58;
    const anchor: Vec3 = layout === "wide" ? [0, side * r, 0] : [side * r, 0, 0];
    const dir = layout === "wide" ? (side > 0 ? "up" : "down") : side > 0 ? "right" : "left";

    useFrame(() => {
        const t = partProgress(explode.current, index, count, stagger);
        const p = explodedPosition(spec, t);
        group.current?.position.set(p[0], p[1], p[2]);
        if (tag.current) {
            const shown = showLabel === "always" || (showLabel === "exploded" && explode.current > 0.55);
            tag.current.dataset.shown = String(shown);
        }
    });

    const inferred = spec.confidence !== undefined && spec.confidence !== "reported";

    return (
        <group
            ref={group}
            rotation={spec.assembled?.rotation ?? [0, 0, 0]}
            {...pointer}
        >
            <StyledPart shape={spec} accent={spec.accent} state={look} />
            {showLabel !== "never" && (
                <Html position={anchor} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
                    <div ref={tag} className="x3-tag" data-dir={dir} data-state={state} style={{ ["--lead" as string]: `${lead}px` }}>
                        <span className="x3-tag-line" />
                        <span className="x3-tag-text">
                            <b>{String(index + 1).padStart(2, "0")}</b>
                            {!compact && spec.label}
                            {!compact && inferred && <i title="Inferred geometry">≈</i>}
                        </span>
                    </div>
                </Html>
            )}
        </group>
    );
}

function Scene({ scene, explode: target, instant, selectedId = null, hoverId = null, labels, onSelect, onHover }: ExplodeCanvasProps) {
    const size = useThree((s) => s.size);
    const layout: Layout = size.width >= size.height * 0.9 ? "wide" : "tall";
    const turn = ROOT_ROTATION[layout];
    const stagger = scene.stagger ?? 0;
    const outline = useMemo(
        () => Array.from({ length: 13 }, (_, i) => explodePoints(scene.parts, i / 12, stagger, turn)),
        [scene.parts, turn, stagger],
    );
    const explode = useContext(ExplodeContext);
    const labelFor = (state: PartState) => {
        if (state === "selected" || state === "hover") return "always";
        return labels === "all" ? "exploded" : "never";
    };
    return (
        <>
            <ExplodeDriver target={target} instant={instant} />
            <Rig look={STUDIO} dir={VIEW_DIR[layout]} frames={outline} explode={explode}>
                <group rotation={turn}>
                    {scene.parts.map((spec, i) => {
                        const state = stateOf(spec.id, selectedId, hoverId);
                        return (
                            <PartNode
                                key={spec.id}
                                spec={spec}
                                index={i}
                                count={scene.parts.length}
                                stagger={stagger}
                                layout={layout}
                                state={state}
                                showLabel={labelFor(state)}
                                compact={labels === "selected"}
                                pointer={onSelect && partPointer(spec.id, (id) => onSelect(nextSelection(selectedId, id)), onHover)}
                            />
                        );
                    })}
                </group>
            </Rig>
        </>
    );
}

// The live WebGL half of ExplodeScene. Loaded lazily: importing this module
// pulls in three.js, so only pages that render a scene pay for it.
export default function ExplodeCanvas(props: ExplodeCanvasProps) {
    const explode = useRef(props.instant ? props.explode : 0);
    return (
        <Stage animate={!props.instant} visible={props.visible} onReady={props.onReady} onPointerMissed={() => props.onSelect?.(null)}>
            <ExplodeContext.Provider value={explode}>
                <Scene {...props} />
            </ExplodeContext.Provider>
        </Stage>
    );
}
