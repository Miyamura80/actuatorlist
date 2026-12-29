// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, type RefObject, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
    BufferAttribute,
    Color,
    type DirectionalLight,
    DoubleSide,
    type Group,
    Mesh,
    MeshBasicMaterial,
    PMREMGenerator,
    type PerspectiveCamera,
    PlaneGeometry,
    Scene,
    Vector3,
} from "three";
import { Exposure } from "./Exposure";
import { type Look, RunContext } from "./types";

// The set the metals reflect: a dark room with soft boxes that fade towards
// their edges, as diffused light does. The key light is a real lamp, so it is
// only faint here.
const PANELS: [width: number, height: number, at: [number, number, number], light: number][] = [
    [13, 7, [0, 7.5, 1], 11],
    [6, 10, [-8, 2, 2], 10],
    [3, 10, [7.5, 2, -3], 18],
    [9, 5, [3, 3, 9], 3.2],
    [14, 2, [0, 2.4, -9], 12],
    [7, 7, [8, 0, 5], 2.6],
    [16, 16, [0, -8, 0], 0.4],
];

function StudioSet({ level, turn }: { level: number; turn: number }) {
    const gl = useThree((s) => s.gl);
    const scene = useThree((s) => s.scene);
    const invalidate = useThree((s) => s.invalidate);
    useLayoutEffect(() => {
        const set = new Scene();
        set.background = new Color(0.13, 0.135, 0.138);
        const meshes = PANELS.map(([w, h, at, light]) => {
            const g = new PlaneGeometry(w, h, 12, 12);
            const uv = g.getAttribute("uv");
            const c = new Float32Array(uv.count * 3);
            for (let i = 0; i < uv.count; i++) {
                const edge = (x: number) => Math.min(1, 4.5 * Math.min(x, 1 - x) + 0.12);
                c.fill(light * edge(uv.getX(i)) * edge(uv.getY(i)) * (0.6 + 0.4 * uv.getY(i)), i * 3, i * 3 + 3);
            }
            g.setAttribute("color", new BufferAttribute(c, 3));
            const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
            m.position.set(...at);
            m.lookAt(0, 0, 0);
            set.add(m);
            return m;
        });
        const pmrem = new PMREMGenerator(gl);
        const target = pmrem.fromScene(set, 0.012);
        scene.environment = target.texture;
        scene.environmentIntensity = level;
        scene.environmentRotation.y = turn;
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
    }, [gl, scene, level, turn, invalidate]);
    return null;
}

interface Fit {
    // Moves the scene so its outline is centred in the frame.
    offset: Vector3;
    distance: number;
}

// Exact fit: the smallest camera distance at which
// every point is inside the frame, with the outline centred.
export function fitPoints(points: Vector3[], dir: Vector3, tanV: number, width: number, height: number, margin: number): Fit {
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
            const lean = tan * p[2];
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
    };
}

interface RigProps {
    look: Look;
    dir: [number, number, number];
    // Outline points of the scene at evenly spaced explodes, assembled first;
    // a scene that does not explode has one frame.
    frames: Vector3[][];
    // Points the floor must stay under, if not all of `frames`.
    ground?: number;
    explode?: RefObject<number>;
    still: boolean;
    // Actors move on tracks while the scene is live.
    acting?: boolean;
    children: ReactNode;
}

// Camera, lights and floor for a look. The scene is moved to the middle of
// the frame rather than the camera, so orbiting stays centred, and the zoom
// follows the explode so a closed assembly fills the frame too.
export function Rig({ look, dir, frames, ground, explode, still, acting, children }: RigProps) {
    const camera = useThree((s) => s.camera) as PerspectiveCamera;
    const size = useThree((s) => s.size);
    const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null;
    const invalidate = useThree((s) => s.invalidate);
    const root = useRef<Group>(null);
    const lamps = useRef<(DirectionalLight | null)[]>([]);
    const floorAt = useRef(0);
    const run = useContext(RunContext);
    const points = frames[frames.length - 1] as Vector3[];
    const { radius, low } = useMemo(() => {
        const mid = points.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / Math.max(1, points.length));
        const r = Math.max(1, ...points.map((p) => p.distanceTo(mid)));
        return { radius: r, low: ground ?? Math.min(...frames.flatMap((f) => f.map((p) => p.y))) - r * 0.012 };
    }, [points, frames, ground]);

    // Process scenes are spread out, so nothing in them may run out of frame.
    const margin = acting ? Math.max(1.02, look.margin) : look.margin;
    const fit = useMemo(() => {
        const back = new Vector3(...dir).normalize();
        const tanV = Math.tan((camera.fov * Math.PI) / 360);
        const fits = frames.map((p) => fitPoints(p, back, tanV, size.width, size.height, margin));
        const open = fits[fits.length - 1] as Fit;
        // The camera stays at the open distance and zooms in on what is less
        // than fully exploded.
        const steps = fits.map((f) => ({ offset: f.offset, zoom: open.distance / f.distance }));
        return { open, steps, back };
    }, [frames, dir, margin, camera.fov, size.width, size.height]);
    const lights = useMemo(() => ({ key: new Vector3(...look.key), box: look.box }), [look]);

    useLayoutEffect(() => {
        const d = fit.open.distance;
        camera.position.copy(fit.back).multiplyScalar(d);
        camera.near = Math.max(0.5, d / 60);
        camera.far = d * 4 + radius * 6;
        camera.lookAt(0, 0, 0);
        controls?.target.set(0, 0, 0);
        controls?.update();
        lamps.current.forEach((l, i) => {
            if (!l) return;
            const s = l.shadow.camera;
            s.left = s.bottom = -radius * 1.2;
            s.right = s.top = radius * 1.2;
            s.near = radius * 0.2;
            s.far = radius * 6;
            s.updateProjectionMatrix();
            l.shadow.normalBias = radius * (i ? 0.007 : 0.0035);
        });
        invalidate();
    }, [fit, camera, controls, radius, invalidate]);

    useFrame((_, dt) => {
        if (!still && look.runs) run.current += Math.min(dt, 0.1) * 1.1;
        const t = explode ? explode.current : 1;
        const at = t * (fit.steps.length - 1);
        const from = fit.steps[Math.floor(at)] ?? fit.steps[0];
        const to = fit.steps[Math.ceil(at)] ?? from;
        const g = root.current;
        if (!from || !to || !g) return;
        const mix = at - Math.floor(at);
        g.position.lerpVectors(from.offset, to.offset, mix);
        floorAt.current = low + g.position.y;
        const zoom = from.zoom + (to.zoom - from.zoom) * mix;
        if (Math.abs(camera.zoom - zoom) > 1e-4) {
            camera.zoom = zoom;
            camera.updateProjectionMatrix();
        }
    }, -1.5);

    useEffect(() => {
        invalidate();
    }, [explode, invalidate]);

    return (
        <>
            <StudioSet level={look.ambient} turn={look.turn} />
            {[0, 1, 2].map((i) => (
                <directionalLight
                    key={i}
                    ref={(l) => {
                        lamps.current[i] = l;
                    }}
                    intensity={i ? 0 : look.power}
                    castShadow
                    shadow-radius={i ? 2.5 : 1.5}
                    shadow-mapSize={i ? [1024, 1024] : [2048, 2048]}
                />
            ))}
            <group ref={root}>{children}</group>
            <Exposure
                look={look}
                radius={radius}
                lights={lights}
                lamps={lamps}
                focus={fit.open.distance - radius * 0.15}
                floorAt={floorAt}
                floorSize={radius * 6}
                explode={explode}
                running={look.runs && !still && !acting}
                moving={Boolean(acting) && !still}
            />
        </>
    );
}
