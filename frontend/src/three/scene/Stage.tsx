// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import {
    type ReconcilerRoot,
    createRoot,
    events,
    extend,
    useFrame,
    useThree,
} from "@react-three/fiber";
import {
    type ReactNode,
    useEffect,
    useInsertionEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Color,
    DirectionalLight,
    Group,
    InstancedMesh,
    Mesh,
    TOUCH,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// R3F's <Canvas> registers the whole THREE namespace, which defeats tree
// shaking. The kit registers only the classes it renders, which keeps the
// lazy 3D chunk inside its size budget.
extend({ Color, DirectionalLight, Group, InstancedMesh, Mesh });

export interface StageProps {
    // Animate every frame; otherwise render on demand (reduced motion, idle).
    animate: boolean;
    // False while the scene is scrolled out of view: stop rendering.
    visible: boolean;
    onReady?: () => void;
    onPointerMissed?: () => void;
    children: ReactNode;
}

interface Size {
    width: number;
    height: number;
    top: number;
    left: number;
}

// The one canvas setup every kit scene uses: a black stage, and orbit without
// zoom or pan so the page keeps its scroll.
export function Stage({ animate, visible, onReady, onPointerMissed, children }: StageProps) {
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
    const [size, setSize] = useState<Size | null>(null);
    const [failure, setFailure] = useState<Error | null>(null);
    // Rethrown here so the frame's boundary puts the poster back.
    if (failure) throw failure;

    useLayoutEffect(() => {
        const el = wrap.current;
        if (!el) return;
        const measure = () => {
            const r = el.getBoundingClientRect();
            setSize((s) =>
                s && s.width === r.width && s.height === r.height
                    ? s
                    : { width: r.width, height: r.height, top: r.top, left: r.left },
            );
        };
        measure();
        if (typeof ResizeObserver !== "function") return;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // Insertion cleanups survive StrictMode's effect replay, so the WebGL
    // context is created once and released only on real removal.
    useInsertionEffect(
        () => () => {
            root.current?.unmount();
            root.current = null;
        },
        [],
    );

    // A driver may drop the context at any time, which would leave it black.
    useEffect(() => {
        const el = canvas.current;
        const onLost = () => setFailure(new Error("WebGL context lost"));
        el?.addEventListener("webglcontextlost", onLost);
        return () => el?.removeEventListener("webglcontextlost", onLost);
    }, []);

    const frameloop = !visible ? "never" : animate ? "always" : "demand";
    useLayoutEffect(() => {
        const el = canvas.current;
        if (!el || !size || size.width === 0 || size.height === 0) return;
        if (!root.current) root.current = createRoot(el);
        const r = root.current;
        r.configure({
            // The exposures are drawn into their own buffers, which do the
            // smoothing.
            gl: { antialias: false, alpha: false, localClippingEnabled: true },
            shadows: "percentage",
            events,
            frameloop,
            dpr: [1, 2],
            camera: { fov: 26, near: 1, far: 8000, position: [0, 0, 600] },
            size,
            onPointerMissed,
            onCreated: (state) => {
                if (wrap.current) state.events.connect?.(wrap.current);
                onReady?.();
            },
        }).then(() =>
            r.render(
                <>
                    <color attach="background" args={["#000000"]} />
                    {children}
                    <Controls />
                </>,
            ),
        ).catch(setFailure);
    });

    return (
        <div ref={wrap} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
            <canvas ref={canvas} style={{ display: "block", width: "100%", height: "100%" }} />
        </div>
    );
}

// Orbit without zoom or pan. One finger scrolls the page (touch-action
// pan-y); two fingers turn the model, so a phone user never gets stuck.
function Controls() {
    const camera = useThree((s) => s.camera);
    const gl = useThree((s) => s.gl);
    const set = useThree((s) => s.set);
    const invalidate = useThree((s) => s.invalidate);
    const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);
    useEffect(() => {
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.dampingFactor = 0.1;
        controls.rotateSpeed = 0.55;
        controls.touches = { ONE: null, TWO: TOUCH.DOLLY_ROTATE };
        gl.domElement.style.touchAction = "pan-y";
        const onChange = () => invalidate();
        controls.addEventListener("change", onChange);
        set({ controls });
        return () => {
            controls.removeEventListener("change", onChange);
            controls.dispose();
            set({ controls: null });
        };
    }, [controls, gl, set, invalidate]);
    useFrame(() => controls.update(), -1);
    return null;
}
