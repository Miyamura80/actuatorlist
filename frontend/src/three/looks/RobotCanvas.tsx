// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, type Group, Plane, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RobotKind } from "../../lib/robot-art";
import { arm, humanoid, quadruped } from "../../lib/robot-art/models";
import { V, basis } from "../../lib/robot-art/math";
import type { Material as RobotMaterial, Mesh as RobotMesh, Primitive, Scene as RobotModel } from "../../lib/robot-art/scene";
import { Stage } from "../scene/Stage";
import { CORE_CYAN, CYAN, type Finish } from "./palette";
import { Rig } from "./Rig";
import { type Skin, createSkin } from "./skins";
import { LOOKS, type Look, type LookId, RunContext } from "./types";

// The three robots in the four looks. The models are the site's own real-scale
// kinematic ones, in metres; here they become solid geometry in millimetres.

const POSES: Record<RobotKind, Record<LookId, () => RobotModel>> = {
    robot_arm: {
        studio: () => arm({ q1: 0.35, q2: 1.15, q3: -1.5, q4: 0.35 }),
        section: () => arm({ q1: 0.1, q2: 1.35, q3: -1.75, q4: 0.4 }),
        closeup: () => arm({ q1: 0.1, q2: 1.0, q3: -1.55, q4: 0.45, grip: 0.03 }),
        xray: () => arm({ q1: 0.5, q2: 1.5, q3: -1.35, q4: -0.15 }),
    },
    humanoid: {
        studio: () => humanoid({ hipL: 0.1, hipR: -0.08, kneeL: -0.14, kneeR: -0.08, shL: -0.1, shR: 0.12, elL: 0.35, elR: 0.3 }),
        section: () => humanoid({ hipL: 0.04, hipR: 0.0, kneeL: -0.06, kneeR: -0.04, shL: 0.1, shR: 0.1, elL: 1.2, elR: 1.2 }),
        closeup: () => humanoid({ hipL: 0.2, hipR: -0.1, kneeL: -0.3, kneeR: -0.15, shL: 0.35, shR: -0.15, elL: 1.1, elR: 0.6 }),
        xray: () => humanoid(),
    },
    quadruped: {
        studio: () => quadruped(),
        section: () => quadruped({ h: 0.32 }),
        closeup: () => quadruped({ feet: [[0.09, 0.05], [-0.05, 0], [-0.07, 0], [0.07, 0.05]] }),
        xray: () => quadruped({ h: 0.27, feet: [[0.06, 0], [-0.02, 0], [-0.05, 0], [0.04, 0]] }),
    },
};

// "cap" is the thin end cover on each joint drum, which the models draw as
// shell.
type RobotFinish = RobotMaterial | "cap";

// The actuators are what this site is about, so they take the cyan.
const SKIN: Record<RobotFinish, Finish> = {
    cap: { color: CYAN, metal: 0.65, rough: 0.3, shell: true, grain: "turned" },
    shell: { color: "#969da0", metal: 0.05, rough: 0.34, shell: true, grain: "satin" },
    dark: { color: "#3f4243", metal: 0.35, rough: 0.42, shell: true },
    metal: { color: "#c3ccce", metal: 1, rough: 0.24, grain: "turned" },
    rubber: { color: "#202222", metal: 0, rough: 0.9 },
    glass: { color: "#131414", metal: 0.6, rough: 0.08, grain: "none" },
    accent: { color: CORE_CYAN, metal: 0, rough: 0.4, emits: 1, grain: "none" },
    accent2: { color: CORE_CYAN, metal: 0, rough: 0.4, emits: 0.5, grain: "none" },
    act: { color: CYAN, metal: 0.65, rough: 0.34 },
    actD: { color: "#323435", metal: 0.7, rough: 0.45 },
    actB: { color: "#ccd6d9", metal: 1, rough: 0.18, grain: "turned" },
    actK: { color: "#1f2020", metal: 0.8, rough: 0.4 },
};

const DIRS: Record<RobotKind, [number, number, number]> = {
    robot_arm: [0.5, 0.3, 0.82],
    humanoid: [0.78, 0.2, 0.6],
    quadruped: [0.72, 0.42, 0.78],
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

const pow = (w: number, e: number) => Math.sign(w) * Math.abs(w) ** e;

// A moulded shell, on a grid fine enough that its rounded corners stay round.
function moulded(out: Builder, p: Extract<Primitive, { kind: "sq" }>): void {
    const rows = 40;
    const cols = 80;
    // Even steps along the surface instead of in the parameter, which would
    // crowd the points into the corners.
    const even = (t: number, e: number) => {
        const q = Math.floor(t);
        const f = t - q;
        const a = f ** (1 / e);
        const b = (1 - f) ** (1 / e);
        return q * (Math.PI / 2) + Math.atan2(a, b);
    };
    const point = (i: number, j: number): V3 => {
        const v = even((i / rows) * 2, p.e1) - Math.PI / 2;
        const u = even((j / cols) * 4, p.e2);
        const y = pow(Math.sin(v), p.e1);
        const k = (y + 1) / 2;
        const cv = Math.max(0, Math.cos(v)) ** p.e1;
        const x = p.s[0] * cv * pow(Math.cos(u), p.e2) * (1 + (p.taper[0] - 1) * k);
        const z = -p.s[2] * cv * pow(Math.sin(u), p.e2) * (1 + (p.taper[1] - 1) * k);
        return [0, 1, 2].map((q) => (p.c[q] as number) + (p.axes[0][q] as number) * x + (p.axes[1][q] as number) * p.s[1] * y + (p.axes[2][q] as number) * z) as V3;
    };
    const smooth = (i: number, j: number): V3 => {
        const a = V.sub(point(i, (j + 1) % cols), point(i, (j - 1 + cols) % cols));
        const b = V.sub(point(Math.min(rows, i + 1), j), point(Math.max(0, i - 1), j));
        const n = V.cross(a, b);
        const l = V.len(n);
        if (l > 1e-12) return V.mul(n, 1 / l) as V3;
        return V.mul(p.axes[1], i < rows / 2 ? -1 : 1) as V3;
    };
    out.grid(rows, cols, UP, p.c as V3, point, smooth);
}

// The canvas drawings use coarse primitives; a photograph needs rounded rims,
// seams and screws, so each one is rebuilt finely from what it was made of.
function solid(m: RobotMesh, detail: boolean): BufferGeometry {
    const out = new Builder();
    if (m.prim?.kind === "tube") turned(out, m.prim, detail);
    else if (m.prim) moulded(out, m.prim);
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
    skin: Skin;
}

// True when a drive sits inside the shell, so opening it shows something.
function holdsDrive(m: RobotMesh, model: RobotModel): boolean {
    const p = m.prim;
    if (!p) return false;
    return model.motors.some(({ c }) => {
        if (p.kind === "sq") {
            const d = V.sub(c, p.c);
            return p.axes.every((a, i) => Math.abs(V.dot(d, a)) < (p.s[i] as number) * 0.95);
        }
        const axis = V.sub(p.b, p.a);
        const t = V.dot(V.sub(c, p.a), axis) / V.dot(axis, axis);
        return t > 0 && t < 1 && V.len(V.sub(c, V.lerp(p.a, p.b, t))) < p.r0 * 0.6;
    });
}

// One draw per material, except in the section look, where every shell opens
// along its own middle and so needs its own cutting plane.
function bodies(model: RobotModel, look: Look): Body[] {
    const cut = look.id === "section";
    const groups = new Map<string, { mat: RobotFinish; opens: boolean; at: Vector3; parts: BufferGeometry[] }>();
    model.meshes.forEach((m, i) => {
        const mat = finishOf(m);
        // A status light on a head reads as a face; the visor stays plain.
        if (mat === "accent" && V.len(V.sub(m.c, model.tip)) < 0.15) return;
        // An end cover on the viewer's side goes with the half that is cut away.
        const drum = model.meshes[i - 1];
        if (cut && mat === "cap" && drum && (m.c[2] as number) > (drum.c[2] as number) + 0.02 && holdsDrive(drum, model)) return;
        const opens = cut && SKIN[mat].shell === true && mat !== "cap" && holdsDrive(m, model);
        const key = opens ? `${mat}${i}` : mat;
        const group = groups.get(key) ?? { mat, opens, at: new Vector3(...m.c).multiplyScalar(1000), parts: [] };
        group.parts.push(solid(m, mat === "cap" || mat === "shell"));
        groups.set(key, group);
    });
    return [...groups.values()].map(({ mat, opens, at, parts }) => {
        const geometry = mergeGeometries(parts) ?? new BufferGeometry();
        for (const p of parts) p.dispose();
        const actuator = mat.startsWith("act");
        const skin = createSkin(look.id, { finish: SKIN[mat], size: 60, own: true, solid: actuator });
        skin.apply({});
        const plane = opens ? new Plane(new Vector3(0, 0, -1), 0) : undefined;
        if (plane) {
            // Remove the half that faces the viewer; the far half shows its
            // inside, with the drive standing in it.
            skin.open?.(plane);
        }
        return {
            geometry,
            skin,
            cut: plane && { plane, at: at.z + 2 },
        };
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
    const model = useMemo(() => POSES[kind][id](), [kind, id]);
    const list = useMemo(() => bodies(model, look), [model, look]);
    const frames = useMemo(
        () => [model.meshes.flatMap((m) => m.v.filter((p, i) => i % 7 === 0 && !(portrait && (p[1] as number) < 0.55)).map((p) => new Vector3(...p).multiplyScalar(1000)))],
        [model, portrait],
    );
    const ground = useMemo(() => Math.min(...model.meshes.flatMap((m) => m.v.map((p) => p[1]))) * MM, [model]);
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
