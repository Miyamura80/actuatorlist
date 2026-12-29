// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, type Group, type Matrix4, Plane, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RobotKind } from "../../lib/robot-art";
import { Stage } from "../scene/Stage";
import { CYAN, type Finish } from "./palette";
import { Rig } from "./Rig";
import { robotDrives } from "./robot-drives";
import { type RobotFile, type RobotMaterial, linkFrames, loadRobot, placePieces } from "./robot-file";
import { OPENED, POSES } from "./robot-poses";
import { type Skin, litSkin } from "./skins";
import { CUTAWAY } from "./types";

// The three robots: a Unitree G1, a Unitree Go2 and an I2RT YAM arm, from the
// makers' own CAD (see robot-file.ts), opened on the viewer's side to show a
// drive at each joint.

const SKIN: Record<RobotMaterial, Finish> = {
    shell: { color: "#9aa1a3", metal: 0.45, rough: 0.46, grain: "satin" },
    dark: { color: "#3b3f40", metal: 0.45, rough: 0.4, grain: "satin" },
    metal: { color: "#c3ccce", metal: 1, rough: 0.24, grain: "satin" },
    rubber: { color: "#17191a", metal: 0, rough: 0.8, grain: "satin" },
    // Matt enough that no pair of highlights can read as eyes.
    glass: { color: "#0b0c0c", metal: 0.1, rough: 0.42, grain: "satin" },
    // The joints are what this site is about, so they take the cyan.
    joint: { color: CYAN, metal: 0.6, rough: 0.32, grain: "satin" },
};
// Hollow bodies, which the cutaway may open.
const HOLLOW = new Set<RobotMaterial>(["shell", "dark"]);

const DIRS: Record<RobotKind, [number, number, number]> = {
    robot_arm: [0.3, 0.26, 0.9],
    humanoid: [0.86, 0.14, 0.52],
    quadruped: [0.5, 0.3, 0.86],
};

// Reach of a typical link, which sets the scale of the surface marks.
const LINK_SIZE = 60;

interface Body {
    geometry: BufferGeometry;
    skin: Skin;
    // Where an opened body is cut, in the robot's own frame.
    cut?: { plane: Plane; at: number };
}

// One draw per material, except that every opened link is cut along its own
// middle and so needs its own cutting plane.
function bodies(kind: RobotKind, file: RobotFile): Body[] {
    const frames = linkFrames(file, POSES[kind]);
    const groups = new Map<unknown, { finish: Finish; at?: number; parts: BufferGeometry[] }>();
    const add = (key: unknown, finish: Finish, geometry: BufferGeometry, at?: number) => {
        const group = groups.get(key) ?? { finish, at, parts: [] };
        group.parts.push(geometry);
        groups.set(key, group);
    };
    for (const { link, mat, geometry } of placePieces(file, frames)) {
        const opens = HOLLOW.has(mat) && OPENED[kind].test(link);
        const at = opens ? new Vector3().setFromMatrixPosition(frames.get(link) as Matrix4).z : undefined;
        add(opens ? `${mat}:${link}` : mat, SKIN[mat], geometry, at);
    }
    for (const { finish, geometry } of robotDrives(kind, frames)) add(finish, finish, geometry);
    return [...groups.values()].map(({ finish, at, parts }) => {
        const geometry = mergeGeometries(parts) ?? new BufferGeometry();
        for (const p of parts) p.dispose();
        // Remove the half that faces the viewer; the far half shows its
        // inside, with the drive standing in it.
        const cut = at === undefined ? undefined : { plane: new Plane(new Vector3(0, 0, -1), 0), at };
        return { geometry, skin: litSkin(finish, LINK_SIZE, cut?.plane), cut };
    });
}

function Robot({ list }: { list: Body[] }) {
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
                <mesh key={`${i}`} geometry={b.geometry} material={b.skin.face} castShadow={!b.skin.clear} receiveShadow />
            ))}
        </group>
    );
}

export interface RobotCanvasProps {
    kind: RobotKind;
    visible: boolean;
    // Frame a humanoid from the knees up, for wide boxes where a whole
    // standing figure would be a sliver.
    portrait?: boolean;
    onReady?: () => void;
}

export default function RobotCanvas({ kind, visible, portrait, onReady }: RobotCanvasProps) {
    const file = use(loadRobot(kind));
    const list = useMemo(() => bodies(kind, file), [kind, file]);
    const { frames, ground } = useMemo(() => {
        const points: Vector3[] = [];
        let ground = Infinity;
        for (const { geometry } of list) {
            const p = geometry.getAttribute("position");
            for (let i = 0; i < p.count; i++) {
                const y = p.getY(i);
                ground = Math.min(ground, y);
                if (i % 11 === 0) points.push(new Vector3().fromBufferAttribute(p, i));
            }
        }
        return { frames: [portrait ? points.filter((p) => p.y > ground + 560) : points], ground };
    }, [list, portrait]);
    useLayoutEffect(
        () => () => {
            for (const b of list) {
                b.geometry.dispose();
                b.skin.dispose();
            }
        },
        [list],
    );
    return (
        <Stage animate={false} visible={visible} onReady={onReady}>
            <Rig look={CUTAWAY} dir={DIRS[kind]} frames={frames} ground={ground}>
                <Robot list={list} />
            </Rig>
        </Stage>
    );
}
