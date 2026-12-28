// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, type RefObject, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
    BoxGeometry,
    type DirectionalLight,
    Color,
    type Group,
    Mesh,
    MeshBasicMaterial,
    PMREMGenerator,
    type PerspectiveCamera,
    Scene,
    Vector3,
} from "three";
import { type Look, RunContext } from "./types";

// Soft boxes on a dim set: what the metals reflect. Drawn once per renderer.
const PANELS: [size: [number, number, number], at: [number, number, number], light: number][] = [
    [[8, 0.1, 5], [0, 7, 2], 9],
    [[0.1, 5, 6], [-7, 2, 3], 5],
    [[0.1, 6, 2.4], [7, 2.5, -1], 7],
    [[5, 3, 0.1], [2, 1, 8], 2.2],
    [[9, 0.4, 0.1], [0, -1.5, -7], 3],
    [[0.1, 7, 9], [9, -1, -5], 1.6],
    [[14, 0.1, 14], [0, -8, 0], 0.5],
];

function Studio({ level }: { level: number }) {
    const gl = useThree((s) => s.gl);
    const scene = useThree((s) => s.scene);
    const invalidate = useThree((s) => s.invalidate);
    useLayoutEffect(() => {
        const set = new Scene();
        set.background = new Color(0.24, 0.26, 0.27);
        const meshes = PANELS.map(([size, at, light]) => {
            const m = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(light, light, light) }));
            m.position.set(...at);
            set.add(m);
            return m;
        });
        const pmrem = new PMREMGenerator(gl);
        const target = pmrem.fromScene(set, 0.03);
        scene.environment = target.texture;
        scene.environmentIntensity = level;
        invalidate();
        return () => {
            scene.environment = null;
            target.dispose();
            pmrem.dispose();
            for (const m of meshes) {
                m.geometry.dispose();
                m.material.dispose();
            }
        };
    }, [gl, scene, level, invalidate]);
    return null;
}

interface Fit {
    // Moves the scene so its outline is centred in the frame.
    offset: Vector3;
    distance: number;
    scale: number;
}

// Exact fit: the smallest camera distance (or largest orthographic scale) at
// which every point is inside the frame, with the outline centred.
export function fitPoints(points: Vector3[], dir: Vector3, tanV: number, width: number, height: number, margin: number, ortho: boolean): Fit {
    const back = dir.clone().normalize();
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right).normalize();
    const mid = points.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / Math.max(1, points.length));
    const at = points.map((p) => {
        const v = p.clone().sub(mid);
        return [v.dot(right), v.dot(up), v.dot(back)] as const;
    });
    const span = (axis: 0 | 1, tan: number) => {
        let lo = Number.POSITIVE_INFINITY;
        let hi = Number.NEGATIVE_INFINITY;
        for (const p of at) {
            const lean = ortho ? 0 : tan * p[2];
            lo = Math.min(lo, p[axis] - lean);
            hi = Math.max(hi, p[axis] + lean);
        }
        return { half: (hi - lo) / 2, mid: (hi + lo) / 2 };
    };
    const tV = tanV / margin;
    const tH = (tanV * (width / Math.max(1, height))) / margin;
    const h = span(0, tH);
    const v = span(1, tV);
    const offset = mid.add(right.multiplyScalar(h.mid)).add(up.multiplyScalar(v.mid)).negate();
    return {
        offset,
        distance: Math.max(h.half / tH, v.half / tV),
        scale: Math.min(width / (2 * h.half * margin), height / (2 * v.half * margin)),
    };
}

interface RigProps {
    look: Look;
    dir: [number, number, number];
    // Outline points of the scene at evenly spaced explodes, assembled first;
    // a scene that does not explode has one frame.
    frames: Vector3[][];
    explode?: RefObject<number>;
    still: boolean;
    children: ReactNode;
}

const MARGIN: Record<Look["id"], number> = { studio: 1.12, section: 1.14, iso: 1.14, xray: 1.16 };

// Camera, lights and slow movement for a look. The scene is moved to the
// middle of the frame rather than the camera, so orbiting stays centred, and
// the zoom follows the explode so a closed assembly fills the frame too.
export function Rig({ look, dir, frames, explode, still, children }: RigProps) {
    const camera = useThree((s) => s.camera) as PerspectiveCamera;
    const size = useThree((s) => s.size);
    const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null;
    const invalidate = useThree((s) => s.invalidate);
    const root = useRef<Group>(null);
    const sway = useRef<Group>(null);
    const key = useRef<DirectionalLight>(null);
    const time = useRef(0);
    const run = useContext(RunContext);
    const points = frames[frames.length - 1] as Vector3[];
    const radius = useMemo(() => {
        const mid = points.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / Math.max(1, points.length));
        return Math.max(1, ...points.map((p) => p.distanceTo(mid)));
    }, [points]);

    const fit = useMemo(() => {
        const back = new Vector3(...dir).normalize();
        const tanV = Math.tan(((look.ortho ? 26 : camera.fov) * Math.PI) / 360);
        const measure = (p: Vector3[]) => fitPoints(p, back, tanV, size.width, size.height, MARGIN[look.id], look.ortho);
        const fits = frames.map(measure);
        const open = fits[fits.length - 1] as Fit;
        // The camera stays at the open distance and zooms in on what is less
        // than fully exploded.
        const steps = fits.map((f) => ({ offset: f.offset, zoom: look.ortho ? f.scale / open.scale : open.distance / f.distance }));
        return { open, steps, back };
    }, [frames, dir, look, camera.fov, size.width, size.height]);

    useLayoutEffect(() => {
        const d = look.ortho ? radius * 6 : fit.open.distance;
        camera.position.copy(fit.back).multiplyScalar(d);
        camera.near = look.ortho ? 0.1 : Math.max(0.5, d / 60);
        camera.far = d * 4 + radius * 4;
        camera.lookAt(0, 0, 0);
        controls?.target.set(0, 0, 0);
        controls?.update();
        const l = key.current;
        if (l) {
            l.position.set(-0.5, 1, 0.75).multiplyScalar(radius * 2.4);
            const s = l.shadow.camera;
            s.left = s.bottom = -radius * 1.15;
            s.right = s.top = radius * 1.15;
            s.near = radius * 0.2;
            s.far = radius * 6;
            s.updateProjectionMatrix();
            l.shadow.normalBias = radius * 0.0035;
        }
        invalidate();
    }, [fit, look, camera, controls, radius, invalidate]);

    useFrame((_, dt) => {
        const step = Math.min(dt, 0.1);
        if (!still) {
            time.current += step;
            if (look.runs) run.current += step * 1.1;
        }
        const t = explode ? explode.current : 1;
        const at = t * (fit.steps.length - 1);
        const from = fit.steps[Math.floor(at)] ?? fit.steps[0];
        const to = fit.steps[Math.ceil(at)] ?? from;
        if (!from || !to) return;
        const mix = at - Math.floor(at);
        root.current?.position.lerpVectors(from.offset, to.offset, mix);
        if (sway.current) sway.current.rotation.y = look.sway * Math.sin(time.current * 0.32);
        const zoom = (from.zoom + (to.zoom - from.zoom) * mix) * (look.ortho ? fit.open.scale : 1);
        if (Math.abs(camera.zoom - zoom) > 1e-4) {
            camera.zoom = zoom;
            camera.updateProjectionMatrix();
        }
    }, -1.5);

    useEffect(() => {
        invalidate();
    }, [explode, invalidate]);

    const lit = look.id === "studio" || look.id === "section";
    return (
        <>
            {look.id !== "iso" && <Studio level={look.id === "xray" ? 0.7 : look.id === "section" ? 0.75 : 0.9} />}
            {look.id === "iso" && <hemisphereLight args={["#ffffff", "#cdd8d6", 1.5]} />}
            <directionalLight
                ref={key}
                position={[-1, 2, 1.5]}
                intensity={look.id === "iso" ? 1.7 : 2.1}
                castShadow={lit}
                shadow-mapSize={[2048, 2048]}
            />
            <group ref={sway}>
                <group ref={root}>{children}</group>
            </group>
        </>
    );
}
