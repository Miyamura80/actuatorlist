// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, type Group, Plane, Vector3 } from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RobotKind } from "../../lib/robot-art";
import { arm, humanoid, quadruped } from "../../lib/robot-art/models";
import type { Material as RobotMaterial, Mesh as RobotMesh, Scene as RobotModel } from "../../lib/robot-art/scene";
import { edgeLines } from "../parts/geometry";
import { Stage } from "../scene/Stage";
import type { Finish } from "./palette";
import { outlineHull } from "./refine";
import { Rig } from "./Rig";
import { type Skin, createSkin } from "./skins";
import { LOOKS, type Look, type LookId, RunContext } from "./types";

// The three robots in the four looks. The models are the site's own real-scale
// kinematic ones, in metres; here they become solid geometry in millimetres.

const POSES: Record<RobotKind, Record<LookId, () => RobotModel>> = {
    robot_arm: {
        studio: () => arm({ q1: 0.35, q2: 1.15, q3: -1.5, q4: 0.35 }),
        section: () => arm({ q1: 0.1, q2: 1.35, q3: -1.75, q4: 0.4 }),
        iso: () => arm({ q1: 0.0, q2: 0.95, q3: -1.2, q4: 0.25, grip: 0.03 }),
        xray: () => arm({ q1: 0.5, q2: 1.5, q3: -1.35, q4: -0.15 }),
    },
    humanoid: {
        studio: () => humanoid({ hipL: 0.1, hipR: -0.08, kneeL: -0.14, kneeR: -0.08, shL: -0.1, shR: 0.12, elL: 0.35, elR: 0.3 }),
        section: () => humanoid({ hipL: 0.04, hipR: 0.0, kneeL: -0.06, kneeR: -0.04, shL: 0.1, shR: 0.1, elL: 1.2, elR: 1.2 }),
        iso: () => humanoid({ hipL: 0.45, hipR: -0.3, kneeL: -0.5, kneeR: -0.35, shL: -0.5, shR: 0.55, elL: 0.9, elR: 0.9 }),
        xray: () => humanoid(),
    },
    quadruped: {
        studio: () => quadruped(),
        section: () => quadruped({ h: 0.32 }),
        iso: () => quadruped({ feet: [[0.09, 0.05], [-0.05, 0], [-0.07, 0], [0.07, 0.05]] }),
        xray: () => quadruped({ h: 0.27, feet: [[0.06, 0], [-0.02, 0], [-0.05, 0], [0.04, 0]] }),
    },
};

// "cap" is the thin end cover on each joint drum, which the models draw as
// shell.
type RobotFinish = RobotMaterial | "cap";

const SKIN: Record<RobotFinish, Finish> = {
    cap: { color: "#2f8f8c", metal: 0.55, rough: 0.35, flat: "#38b8b2", shell: true },
    shell: { color: "#d9dedd", metal: 0.05, rough: 0.34, flat: "#f6f8f4", shell: true },
    dark: { color: "#3a4144", metal: 0.35, rough: 0.42, flat: "#46565c", shell: true },
    metal: { color: "#c9ced1", metal: 1, rough: 0.24, flat: "#b9c8cb" },
    rubber: { color: "#1b1f21", metal: 0, rough: 0.9, flat: "#263236" },
    glass: { color: "#0f1719", metal: 0.6, rough: 0.08, flat: "#16343a" },
    accent: { color: "#7de6e2", metal: 0, rough: 0.4, flat: "#38b8b2", emits: 1.2 },
    accent2: { color: "#3d9e9a", metal: 0, rough: 0.4, flat: "#38b8b2", emits: 0.5 },
    act: { color: "#d9772f", metal: 0.9, rough: 0.32, flat: "#e5843c" },
    actD: { color: "#2b3134", metal: 0.7, rough: 0.45, flat: "#2f3d42" },
    actB: { color: "#d5dadc", metal: 1, rough: 0.18, flat: "#d5dddd" },
    actK: { color: "#1c2022", metal: 0.8, rough: 0.4, flat: "#16262a" },
};

const DIRS: Record<RobotKind, [number, number, number]> = {
    robot_arm: [0.5, 0.3, 0.82],
    humanoid: [0.78, 0.2, 0.6],
    quadruped: [0.72, 0.42, 0.78],
};

function solid(m: RobotMesh): BufferGeometry {
    const pos: number[] = [];
    const at = (i: number) => m.v[i]?.map((x) => x * 1000) as [number, number, number];
    for (const f of m.f)
        for (let k = 1; k + 1 < f.length; k++) pos.push(...at(f[0] as number), ...at(f[k] as number), ...at(f[k + 1] as number));
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    // The canvas renderer never cared which way faces wind; lighting does.
    const c = m.c.map((x) => x * 1000) as [number, number, number];
    let v = 0;
    for (let i = 0; i < pos.length; i += 9) {
        const p = pos.slice(i, i + 9).map((x, k) => x - (c[k % 3] as number)) as number[];
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p as [number, number, number, number, number, number, number, number, number];
        v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    if (v < 0) {
        for (let i = 0; i < pos.length; i += 9)
            for (let k = 0; k < 3; k++) {
                const t = pos[i + 3 + k] as number;
                pos[i + 3 + k] = pos[i + 6 + k] as number;
                pos[i + 6 + k] = t;
            }
        g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    }
    return toCreasedNormals(g, 0.6);
}

function finishOf(m: RobotMesh): RobotFinish {
    if (m.mat !== "shell" || m.v.length !== 64) return m.mat;
    const a = m.v[0] as [number, number, number];
    const b = m.v[32] as [number, number, number];
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.015 ? "cap" : "shell";
}

interface Body {
    // Where a sectioned shell is cut, in the robot's own frame.
    cut?: { plane: Plane; at: number };
    geometry: BufferGeometry;
    hull?: BufferGeometry;
    edge?: BufferGeometry | null;
    skin: Skin;
}

// One draw per material, except in the section look, where every shell opens
// along its own middle and so needs its own cutting plane.
function bodies(model: RobotModel, look: Look): Body[] {
    const cut = look.id === "section";
    const groups = new Map<string, { mat: RobotFinish; at: Vector3; parts: BufferGeometry[] }>();
    model.meshes.forEach((m, i) => {
        const mat = finishOf(m);
        // An end cover on the viewer's side goes with the half that is cut away.
        const drum = model.meshes[i - 1];
        if (cut && mat === "cap" && drum && (m.c[2] as number) > (drum.c[2] as number) + 0.02) return;
        const key = cut && SKIN[mat].shell ? `${mat}${i}` : mat;
        const group = groups.get(key) ?? { mat, at: new Vector3(...m.c).multiplyScalar(1000), parts: [] };
        group.parts.push(solid(m));
        groups.set(key, group);
    });
    return [...groups.values()].map(({ mat, at, parts }) => {
        const geometry = mergeGeometries(parts) ?? new BufferGeometry();
        for (const p of parts) p.dispose();
        const actuator = mat.startsWith("act");
        const skin = createSkin(look.id, { finish: SKIN[mat], hatch: 6, solid: actuator });
        skin.apply({});
        const plane = cut && SKIN[mat].shell ? new Plane(new Vector3(0, 0, -1), 0) : undefined;
        if (plane) {
            // Remove the half that faces the viewer; the far half shows its
            // inside, with the drive standing in it.
            skin.open?.(plane);
        }
        return {
            geometry,
            skin,
            cut: plane && { plane, at: at.z + 2 },
            hull: skin.ink ? outlineHull(geometry) : undefined,
            edge: skin.edge && look.id === "iso" ? edgeLines({ geometry, edges: 40 }) : null,
        };
    });
}

function Robot({ list, shadow }: { list: Body[]; shadow: boolean }) {
    const size = useThree((s) => s.size);
    useLayoutEffect(() => {
        for (const b of list) (b.skin.ink?.uniforms.view.value as Vector3 | undefined)?.set(size.width, size.height, 1.5);
    }, [list, size]);
    // The rig moves the robot to centre it, so the cuts follow.
    const root = useRef<Group>(null);
    useFrame(() => {
        const g = root.current;
        if (!g) return;
        g.updateWorldMatrix(true, false);
        const z = g.matrixWorld.elements[14] as number;
        for (const b of list) if (b.cut) b.cut.plane.constant = b.cut.at + z;
    });
    return (
        <group ref={root}>
            {list.map((b, i) => (
                <group key={`${i}`}>
                    <mesh geometry={b.geometry} material={b.skin.face} castShadow={shadow} receiveShadow={shadow} />
                    {b.hull && b.skin.ink && <mesh geometry={b.hull} material={b.skin.ink} />}
                    {b.edge && b.skin.edge && <lineSegments geometry={b.edge} material={b.skin.edge} />}
                </group>
            ))}
        </group>
    );
}

export interface RobotCanvasProps {
    kind: RobotKind;
    look: LookId;
    still: boolean;
    visible: boolean;
    // Frame a humanoid from the knees up, for wide boxes where a whole
    // standing figure would be a sliver.
    portrait?: boolean;
    onReady?: () => void;
}

export default function RobotCanvas({ kind, look: id, still, visible, portrait, onReady }: RobotCanvasProps) {
    const look = LOOKS[id];
    const run = useRef(0);
    const model = useMemo(() => POSES[kind][id](), [kind, id]);
    const list = useMemo(() => bodies(model, look), [model, look]);
    const frames = useMemo(
        () => [model.meshes.flatMap((m) => m.v.filter((p, i) => i % 7 === 0 && !(portrait && (p[1] as number) < 0.55)).map((p) => new Vector3(...p).multiplyScalar(1000)))],
        [model, portrait],
    );
    useLayoutEffect(
        () => () => {
            for (const b of list) {
                b.geometry.dispose();
                b.hull?.dispose();
                b.edge?.dispose();
                b.skin.dispose();
            }
        },
        [list],
    );
    return (
        <Stage animate={!still} visible={visible} onReady={onReady} look={look}>
            <RunContext.Provider value={run}>
                <Rig look={look} dir={look.ortho ? look.loopDir : DIRS[kind]} frames={frames} still={still}>
                    <Robot list={list} shadow={id === "studio" || id === "section"} />
                </Rig>
            </RunContext.Provider>
        </Stage>
    );
}
