// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame } from "@react-three/fiber";
import { use, useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, type Group, type Matrix4, Plane, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RobotKind } from "../../lib/robot-art";
import { V, basis } from "../../lib/robot-art/math";
import { type Mesh as RobotMesh, type Primitive, Scene as RobotModel } from "../../lib/robot-art/scene";
import { Stage } from "../scene/Stage";
import { CYAN, type Finish } from "./palette";
import { Rig } from "./Rig";
import { BANDS, DRIVES, OPENED, POSES } from "./robot-poses";
import { type RobotFile, type RobotMaterial, linkFrames, loadRobot, placePieces } from "./robot-file";
import { type Skin, createSkin } from "./skins";
import { LOOKS, type Look, type LookId, RunContext } from "./types";

// The three robots in the four looks: a Unitree G1, a Unitree Go2 and an I2RT
// YAM arm, from the makers' own CAD (see robot-file.ts), with a drive at each
// joint for the looks that show the inside.

const SKIN: Record<RobotMaterial, Finish> = {
    shell: { color: "#9aa1a3", metal: 0.45, rough: 0.46, shell: true, grain: "satin" },
    dark: { color: "#3b3f40", metal: 0.45, rough: 0.4, shell: true, grain: "satin" },
    metal: { color: "#c3ccce", metal: 1, rough: 0.24, grain: "satin" },
    rubber: { color: "#17191a", metal: 0, rough: 0.8, grain: "satin" },
    // Matt enough that no pair of highlights can read as eyes.
    glass: { color: "#0b0c0c", metal: 0.1, rough: 0.42, grain: "satin" },
    // The joints are what this site is about, so they take the cyan.
    joint: { color: CYAN, metal: 0.6, rough: 0.32, grain: "satin" },
};

const DRIVE: Record<string, Finish> = {
    act: { color: CYAN, metal: 0.65, rough: 0.34 },
    actD: { color: "#323435", metal: 0.7, rough: 0.45 },
    actB: { color: "#ccd6d9", metal: 1, rough: 0.18, grain: "turned" },
    actK: { color: "#1f2020", metal: 0.8, rough: 0.4 },
};

const DIRS: Record<RobotKind, [number, number, number]> = {
    robot_arm: [0.3, 0.26, 0.9],
    humanoid: [0.86, 0.14, 0.52],
    quadruped: [0.5, 0.3, 0.86],
};

// Position, normal, and each point's place on the axis the piece was turned
// about, which the surface shader draws lathe marks around.
class Builder {
    pos: number[] = [];
    nor: number[] = [];
    at: number[] = [];
    axis: number[] = [];

    grid(rows: number, cols: number, axis: V3, c: V3, point: (i: number, j: number) => V3, smooth: (i: number, j: number) => V3): void {
        const p: V3[] = [];
        const n: V3[] = [];
        for (let i = 0; i <= rows; i++)
            for (let j = 0; j <= cols; j++) {
                p.push(point(i, j));
                n.push(smooth(i, j));
            }
        const w = cols + 1;
        const put = (k: number) => {
            const q = p[k] as V3;
            this.pos.push(q[0] * MM, q[1] * MM, q[2] * MM);
            this.nor.push(...(n[k] as V3));
            this.at.push((q[0] - c[0]) * MM, (q[1] - c[1]) * MM, (q[2] - c[2]) * MM);
            this.axis.push(...axis);
        };
        for (let i = 0; i < rows; i++)
            for (let j = 0; j < cols; j++) {
                const a = i * w + j;
                for (const k of [a, a + 1, a + w + 1, a, a + w + 1, a + w]) put(k);
            }
    }

    // Revolve a (radius, height) profile about the line through c along y.
    lathe(c: V3, [x, y, z]: [V3, V3, V3], profile: [number, number][], segments: number): void {
        for (let k = 0; k + 1 < profile.length; k++) {
            const [a, b] = [profile[k], profile[k + 1]] as [[number, number], [number, number]];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (len < 1e-7) continue;
            const nr = (b[1] - a[1]) / len;
            const nh = -(b[0] - a[0]) / len;
            const dir = (j: number, r: number, h: number): V3 => {
                const t = (-j / segments) * Math.PI * 2;
                const [u, v] = [Math.cos(t) * r, Math.sin(t) * r];
                return [0, 1, 2].map((q) => (x[q] as number) * u + (z[q] as number) * v + (y[q] as number) * h) as V3;
            };
            this.grid(1, segments, y, c, (i, j) => {
                const [r, h] = i ? b : a;
                return dir(j, r, h).map((e, q) => e + (c[q] as number)) as V3;
            }, (_, j) => dir(j, nr, nh));
        }
    }

    done(): BufferGeometry {
        const g = new BufferGeometry();
        g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
        g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3));
        g.setAttribute("grainPos", new Float32BufferAttribute(this.at, 3));
        g.setAttribute("grainAxis", new Float32BufferAttribute(this.axis, 3));
        return g;
    }
}

type V3 = [number, number, number];
const MM = 1000;
const UP: V3 = [0, 1, 0];

// A turned body with rounded rims; longer ones get the parting line where
// the end cover meets the housing, and wide end covers get their screws.
function turned(out: Builder, p: Extract<Primitive, { kind: "tube" }>, detail: boolean): void {
    const len = V.len(V.sub(p.b, p.a));
    const axes = basis(V.sub(p.b, p.a)) as [V3, V3, V3];
    const e = Math.min(0.0032, len * 0.3, Math.min(p.r0, p.r1) * 0.2);
    const at = (h: number) => p.r0 + (p.r1 - p.r0) * (h / len);
    const rim = (h: number, s: 1 | -1): [number, number][] =>
        [0, 1, 2, 3, 4].map((k) => {
            const t = ((s < 0 ? k : 4 - k) / 4) * (Math.PI / 2);
            return [at(h) - e + e * Math.sin(t), h - s * e + s * e * Math.cos(t)];
        });
    const profile: [number, number][] = [[0, 0], ...rim(0, -1)];
    if (detail && len > 0.045)
        for (const h of [len * 0.16, len * 0.84]) {
            const w = 0.0007;
            profile.push([at(h), h - w * 2], [at(h) - 0.0016, h - w], [at(h) - 0.0016, h + w], [at(h), h + w * 2]);
        }
    profile.push(...rim(len, 1), [0, len]);
    out.lathe(p.a as V3, axes, profile, 80);
    if (!detail || len > 0.016 || p.r0 < 0.04) return;
    // End cover: a shallow recess ring and six countersunk screws.
    for (const [c, s] of [[p.b, 1], [p.a, -1]] as [V3, 1 | -1][]) {
        const own: [V3, V3, V3] = s > 0 ? axes : [axes[0], V.mul(axes[1], -1) as V3, V.mul(axes[2], -1) as V3];
        for (let i = 0; i < 6; i++) {
            const t = (i / 6) * Math.PI * 2 + 0.3;
            const q = V.add(c, V.add(V.mul(own[0], Math.cos(t) * p.r0 * 0.78), V.mul(own[2], Math.sin(t) * p.r0 * 0.78))) as V3;
            const r = p.r0 * 0.062;
            out.lathe(q, own, [[r, 0], [r, 0.0009], [r * 0.86, 0.0014], [r * 0.5, 0.0014], [r * 0.5, 0.0004], [0, 0.0004]], 20);
        }
    }
}

// The drives come from the site's line-drawn robots, whose coarse primitives
// are rebuilt here with rounded rims.
function solid(m: RobotMesh, detail: boolean): BufferGeometry {
    const out = new Builder();
    if (m.prim?.kind === "tube") turned(out, m.prim, detail);
    else {
        for (const f of m.f) {
            const face = f.map((i) => m.v[i] as V3);
            const [a, b, c] = face as [V3, V3, V3];
            let n = V.norm(V.cross(V.sub(b, a), V.sub(c, a))) as V3;
            const mid = V.mul(face.reduce((s, q) => V.add(s, q) as V3, [0, 0, 0] as V3), 1 / face.length);
            const out1 = V.sub(mid, m.c);
            const order = n[0] * out1[0] + n[1] * out1[1] + n[2] * out1[2] < 0 ? [...face].reverse() : face;
            if (order !== face) n = V.mul(n, -1) as V3;
            for (let k = 1; k + 1 < order.length; k++)
                for (const q of [order[0], order[k], order[k + 1]] as V3[]) {
                    out.pos.push(q[0] * MM, q[1] * MM, q[2] * MM);
                    out.nor.push(...n);
                    out.at.push((q[0] - m.c[0]) * MM, (q[1] - m.c[1]) * MM, (q[2] - m.c[2]) * MM);
                    out.axis.push(...UP);
                }
        }
    }
    return out.done();
}

interface Body {
    // Where a sectioned shell is cut, in the robot's own frame.
    cut?: { plane: Plane; at: number };
    geometry: BufferGeometry;
    skin: Skin;
}

function drives(kind: RobotKind, frames: Map<string, Matrix4>): RobotMesh[] {
    const model = new RobotModel();
    for (const [link, c, a, r, length] of DRIVES[kind]) {
        const m = frames.get(link);
        if (!m) continue;
        const at = new Vector3(...c).applyMatrix4(m).divideScalar(MM);
        const axis = new Vector3(...a).transformDirection(m);
        model.motor(at.toArray(), axis.toArray(), r, length, { jn: link, nm: 0 });
    }
    // Cooling fins are too coarse for a photograph.
    return model.meshes.filter((m) => m.prim || m.mat !== "actD");
}

// One draw per material, except in the section look, where every opened link
// is cut along its own middle and so needs its own cutting plane.
function bodies(kind: RobotKind, file: RobotFile, look: Look): Body[] {
    const frames = linkFrames(file, POSES[kind][look.id]);
    const groups = new Map<string, { finish: Finish; own: boolean; at?: number; parts: BufferGeometry[] }>();
    const add = (key: string, finish: Finish, own: boolean, geometry: BufferGeometry, at?: number) => {
        const group = groups.get(key) ?? { finish, own, at, parts: [] };
        group.parts.push(geometry);
        groups.set(key, group);
    };
    const inside = look.id === "section" || look.id === "xray";
    for (const { link, mat, geometry } of placePieces(file, frames)) {
        const opens = look.id === "section" && SKIN[mat].shell && OPENED[kind].test(link);
        const at = opens ? new Vector3().setFromMatrixPosition(frames.get(link) as Matrix4).z : undefined;
        add(opens ? `${mat}:${link}` : mat, SKIN[mat], false, geometry, at);
    }
    if (kind === "robot_arm")
        for (const [link, c, a, r, length] of BANDS) {
            const m = frames.get(link) as Matrix4;
            const axis = new Vector3(...a).transformDirection(m);
            const mid = new Vector3(...c).applyMatrix4(m).divideScalar(MM);
            const end = (k: number) => mid.clone().addScaledVector(axis, (k * length) / 2).toArray() as V3;
            const out = new Builder();
            turned(out, { kind: "tube", a: end(-1), b: end(1), r0: r, r1: r }, false);
            add("band", SKIN.joint, true, out.done());
        }
    if (inside) for (const m of drives(kind, frames)) add(m.mat, DRIVE[m.mat] as Finish, true, solid(m, false));
    return [...groups.values()].map(({ finish, own, at, parts }) => {
        const geometry = mergeGeometries(parts) ?? new BufferGeometry();
        for (const p of parts) p.dispose();
        const skin = createSkin(look.id, { finish, size: 60, own, solid: own });
        skin.apply({});
        if (at === undefined) return { geometry, skin };
        // Remove the half that faces the viewer; the far half shows its
        // inside, with the drive standing in it.
        const plane = new Plane(new Vector3(0, 0, -1), 0);
        skin.open?.(plane);
        return { geometry, skin, cut: { plane, at } };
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
    const file = use(loadRobot(kind));
    const list = useMemo(() => bodies(kind, file, look), [kind, file, look]);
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
        <Stage animate={!still} visible={visible} onReady={onReady} look={look}>
            <RunContext.Provider value={run}>
                <Rig look={look} dir={DIRS[kind]} frames={frames} ground={ground} still={still}>
                    <Robot list={list} />
                </Rig>
            </RunContext.Provider>
        </Stage>
    );
}
