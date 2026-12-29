// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useLayoutEffect, useMemo, useRef } from "react";
import {
    CustomBlending,
    type DirectionalLight,
    HalfFloatType,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    NeutralToneMapping,
    OneFactor,
    OneMinusSrcAlphaFactor,
    OrthographicCamera,
    PerspectiveCamera,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    SrcAlphaFactor,
    Vector3,
    WebGLRenderTarget,
    type WebGLRenderer,
} from "three";
import { EXPOSURE, dress, swap } from "./surface";
import type { Look } from "./types";

// The camera. A moving scene is drawn once per frame, like any 3D page. Once
// it holds still the same view is exposed many times, each with the lights,
// the lens and the pixel grid moved a little, and the exposures are averaged:
// that gives true soft shadows, contact shadows, brushed highlights, depth of
// field and clean edges for the price of a second of patience.

const EXPOSURES = 48;
// Exposures before the average is good enough to start showing.
const FADE_FROM = 6;
const FADE_TO = 22;
// The buffers take about 80 bytes a pixel, so this keeps them near 200 MB.
const MAX_PIXELS = 2.5e6;

// Radical inverse: a sequence whose every prefix covers [0, 1) evenly.
export function spread(i: number, base: number): number {
    let f = 1;
    let r = 0;
    for (let n = i; n > 0; n = Math.floor(n / base)) {
        f /= base;
        r += f * (n % base);
    }
    return r;
}

const QUAD = /* glsl */ `
varying vec2 vAt;
void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// The most samples up to four this device can take of a float target.
// Extensions add the format, so support varies apart from the general limit.
export function sampleCount(gl: WebGL2RenderingContext): number {
    const offered = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null;
    return Math.max(0, ...[...(offered ?? [])].filter((n) => n <= 4));
}

function targetsFor(width: number, height: number, samples: number) {
    const make = (w: number, h: number, msaa: number, depthBuffer = true) =>
        new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: HalfFloatType, samples: msaa, depthBuffer });
    return {
        live: make(width, height, samples),
        shot: make(width, height, 0),
        sum: make(width, height, 0, false),
        floor: make(width >> 1, height >> 1, 0),
    };
}
type Targets = ReturnType<typeof targetsFor>;

function quads() {
    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const add = new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: CustomBlending,
        blendSrc: SrcAlphaFactor,
        blendDst: OneMinusSrcAlphaFactor,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: OneFactor,
        toneMapped: false,
        uniforms: { map: { value: null }, share: { value: 1 } },
        vertexShader: QUAD,
        fragmentShader: /* glsl */ `
            uniform sampler2D map;
            uniform float share;
            varying vec2 vAt;
            void main() { gl_FragColor = vec4(clamp(texture2D(map, vAt).rgb, 0.0, 12.0), share); }`,
    });
    const show = new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { live: { value: null }, sum: { value: null }, mixed: { value: 0 } },
        vertexShader: QUAD,
        fragmentShader: /* glsl */ `
            uniform sampler2D live;
            uniform sampler2D sum;
            uniform float mixed;
            varying vec2 vAt;
            void main() {
                gl_FragColor = vec4(mix(texture2D(live, vAt).rgb, texture2D(sum, vAt).rgb, mixed), 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                // Half a step of noise hides banding in the dark falloff.
                float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
                gl_FragColor.rgb += (n - 0.5) / 255.0 * step(0.002, gl_FragColor.g);
            }`,
    });
    const geometry = new PlaneGeometry(2, 2);
    const quad = new Mesh(geometry, add);
    quad.frustumCulled = false;
    scene.add(quad);
    return {
        draw(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null) {
            quad.material = material;
            gl.setRenderTarget(target);
            gl.render(scene, camera);
        },
        add,
        show,
        dispose() {
            geometry.dispose();
            add.dispose();
            show.dispose();
        },
    };
}

const FLOOR = /* glsl */ `
    vec4 mp = mirrorMatrix * vec4( vWorldAt, 1.0 );
    vec2 blur = vec2( dither( gl_FragCoord.xy ), dither2( gl_FragCoord.xy ) ) - 0.5;
    blur *= 0.035 * settle;
    vec3 seen = min( texture2D( mirror, mp.xy / mp.w + blur ).rgb, vec3( 6.0 ) );
    float glance = pow( 1.0 - abs( dot( normal, geometryViewDir ) ), 3.0 );
    // The floor is a pool of light that falls away to the page's black.
    float pool = 1.0 - smoothstep( 0.15, 1.0, length( vFloor ) );
    outgoingLight = ( totalDiffuse + totalSpecular * 0.12 ) * pool * pool + seen * ( sheen * ( 0.5 + 1.6 * glance ) * ( 0.55 + 0.45 * settle ) ) * smoothstep( 0.0, 0.5, pool );
    #include <opaque_fragment>`;

export function floorMaterial(map: { value: unknown }, matrix: { value: Matrix4 }, sheen: number): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ color: "#0f1010", roughness: 0.55, metalness: 0 });
    dress(m, { grain: "none", size: 1 });
    const base = m.onBeforeCompile;
    m.customProgramCacheKey = () => "studio-floor";
    m.onBeforeCompile = (shader, gl) => {
        base.call(m, shader, gl);
        Object.assign(shader.uniforms, { mirror: map, mirrorMatrix: matrix, sheen: { value: sheen } });
        shader.fragmentShader = `uniform sampler2D mirror;\nuniform mat4 mirrorMatrix;\nuniform float sheen;\nvarying vec2 vFloor;\n${swap(shader.fragmentShader, "#include <opaque_fragment>", FLOOR)}`;
        shader.vertexShader = `varying vec2 vFloor;\n${swap(shader.vertexShader, "#include <begin_vertex>", "#include <begin_vertex>\nvFloor = position.xy * 2.0;")}`;
    };
    return m;
}

const up = new Vector3(0, 1, 0);
const v1 = new Vector3();
const v2 = new Vector3();
const v3 = new Vector3();

// The view a mirror lying at height y shows.
function reflectView(camera: PerspectiveCamera, y: number, out: PerspectiveCamera, matrix: Matrix4): void {
    v1.setFromMatrixPosition(camera.matrixWorld);
    v1.y = 2 * y - v1.y;
    camera.getWorldDirection(v2);
    v2.y = -v2.y;
    out.up.copy(up).applyQuaternion(camera.quaternion);
    out.up.y = -out.up.y;
    out.position.copy(v1);
    out.lookAt(v3.copy(v1).add(v2));
    out.updateMatrixWorld();
    out.projectionMatrix.copy(camera.projectionMatrix);
    out.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    matrix.multiply(out.projectionMatrix).multiply(out.matrixWorldInverse);
}

interface LightRig {
    // Where the soft box stands, its half size as a share of its distance.
    key: Vector3;
    box: number;
}

// Exposure `at` of the lights: the key wanders over its soft box, the two sky
// lamps over the whole studio. The live preview holds all three still.
function aimLamps([key, sky, ground]: DirectionalLight[], lights: LightRig, reach: number, at: number, live: boolean): void {
    const place = (lamp: DirectionalLight | undefined, d: Vector3) => {
        lamp?.position.copy(d).multiplyScalar(reach);
        lamp?.updateMatrixWorld();
    };
    v1.copy(lights.key).normalize();
    if (!live) {
        v2.crossVectors(up, v1).normalize();
        v3.crossVectors(v1, v2);
        v1.addScaledVector(v2, (spread(at, 2) - 0.5) * 2 * lights.box).addScaledVector(v3, (spread(at, 3) - 0.5) * 2 * lights.box).normalize();
    }
    place(key, v1);
    [sky, ground].forEach((lamp, k) => {
        if (live) v1.set(k ? -0.7 : 0.5, 0.75, k ? 0.5 : -0.2).normalize();
        else {
            const h = 1 - 2 * spread(at * 2 + k, 2);
            const a = Math.PI * 2 * spread(at * 2 + k, 3);
            v1.set(Math.sqrt(1 - h * h) * Math.cos(a), h, Math.sqrt(1 - h * h) * Math.sin(a));
        }
        place(lamp, v1);
    });
}

// Draw through exposure `at` of the lens, a point on the aperture and a point
// inside the pixel, then put the camera back.
function withLens(camera: PerspectiveCamera, at: number, opening: number, focus: number, width: number, height: number, draw: () => void): void {
    const position = camera.position.clone();
    const projection = camera.projectionMatrix.clone();
    const a = Math.PI * 2 * spread(at, 5);
    const r = Math.sqrt(spread(at, 7)) * opening;
    const dx = r * Math.cos(a);
    const dy = r * Math.sin(a);
    v2.setFromMatrixColumn(camera.matrixWorld, 0);
    v3.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(v2, dx).addScaledVector(v3, dy);
    const e = camera.projectionMatrix.elements;
    e[8] = (e[8] as number) - (dx * (e[0] as number)) / focus + ((spread(at, 2) - 0.5) * 2.4) / width;
    e[9] = (e[9] as number) - (dy * (e[5] as number)) / focus + ((spread(at, 3) - 0.5) * 2.4) / height;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    draw();
    camera.position.copy(position);
    camera.projectionMatrix.copy(projection);
    camera.projectionMatrixInverse.copy(projection).invert();
    camera.updateMatrixWorld();
}

interface Props {
    look: Look;
    radius: number;
    lights: LightRig;
    lamps: RefObject<(DirectionalLight | null)[]>;
    // Distance from the camera to what is in focus.
    focus: number;
    floorAt: RefObject<number>;
    floorSize: number;
    explode?: RefObject<number>;
    // Actors are moving: draw plain frames.
    moving: boolean;
}

export function Exposure({ look, radius, lights, lamps, focus, floorAt, floorSize, explode, moving }: Props) {
    const gl = useThree((s) => s.gl);
    const scene = useThree((s) => s.scene);
    const camera = useThree((s) => s.camera) as PerspectiveCamera;
    const size = useThree((s) => s.size);
    const dpr = useThree((s) => s.viewport.dpr);
    const invalidate = useThree((s) => s.invalidate);
    const count = useRef(0);
    const seen = useRef<number[]>([]);
    const quad = useMemo(() => quads(), []);
    const targets = useRef<Targets | null>(null);
    const mirror = useMemo(() => ({ map: { value: null as unknown }, matrix: { value: new Matrix4() }, camera: new PerspectiveCamera() }), []);
    const floor = useMemo(() => {
        const mesh = new Mesh(new PlaneGeometry(1, 1), floorMaterial(mirror.map, mirror.matrix, look.sheen));
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        return mesh;
    }, [mirror, look]);

    useLayoutEffect(() => {
        const was = gl.toneMapping;
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
        return () => {
            gl.toneMapping = was;
        };
    }, [gl]);
    useLayoutEffect(() => {
        // A large, dense screen gets a slightly softer picture instead of
        // half a gigabyte of buffers.
        const ratio = Math.min(dpr, Math.sqrt(MAX_PIXELS / (size.width * size.height)));
        const made = targetsFor(Math.floor(size.width * ratio), Math.floor(size.height * ratio), sampleCount(gl.getContext() as WebGL2RenderingContext));
        targets.current = made;
        mirror.map.value = made.floor.texture;
        seen.current = [];
        invalidate();
        return () => {
            for (const t of Object.values(made)) t.dispose();
        };
    }, [gl, size.width, size.height, dpr, mirror, invalidate]);
    useLayoutEffect(
        () => () => {
            floor.geometry.dispose();
            floor.material.dispose();
        },
        [floor],
    );
    useLayoutEffect(() => () => quad.dispose(), [quad]);
    // Any change React knows about (selection, hover, a new scene) starts over.
    useLayoutEffect(() => {
        seen.current = [];
        invalidate();
    });

    // The scene into `target`, with its reflection in the floor.
    const shoot = (target: WebGLRenderTarget, reflection: WebGLRenderTarget) => {
        gl.shadowMap.autoUpdate = true;
        if (floor.visible) {
            reflectView(camera, floor.position.y, mirror.camera, mirror.matrix.value);
            floor.visible = false;
            gl.setRenderTarget(reflection);
            gl.render(scene, mirror.camera);
            floor.visible = true;
            gl.shadowMap.autoUpdate = false;
        }
        gl.setRenderTarget(target);
        gl.render(scene, camera);
        gl.shadowMap.autoUpdate = true;
    };
    // Fold exposure i into the average of the ones before it.
    const accumulate = (t: Targets, i: number) => {
        const auto = gl.autoClear;
        gl.autoClear = false;
        quad.add.uniforms.map.value = t.shot.texture;
        quad.add.uniforms.share.value = 1 / i;
        quad.draw(gl, quad.add, t.sum);
        gl.autoClear = auto;
    };

    // Priority 1 takes drawing over from the render loop.
    useFrame(() => {
        const t = targets.current;
        const on = lamps.current.filter((l) => l !== null);
        if (!t || on.length < 3) return;
        const canvas = gl.domElement;
        // Less than half a pixel of drift does not start over: the glide
        // after a turn takes seconds to stop completely.
        const now = [...camera.position.toArray().map((v) => v / radius), camera.zoom, explode?.current ?? 0];
        if (moving || now.some((v, k) => !(Math.abs(v - (seen.current[k] ?? Number.NaN)) < 1.5e-3))) {
            seen.current = now;
            count.current = 0;
            canvas.dataset.settled = "false";
        }
        if (count.current > EXPOSURES) return;
        const i = count.current;
        const live = i === 0;
        const at = i + 1;
        floor.position.y = floorAt.current;
        floor.scale.setScalar(floorSize);
        floor.visible = camera.position.y > floor.position.y;
        aimLamps(on, lights, radius * 2.6, at, live);
        EXPOSURE.settle.value = live ? 0 : 1;
        EXPOSURE.seed.value.set((at * 0.7548776662) % 1, (at * 0.5698402909) % 1);

        if (live) shoot(t.live, t.floor);
        else {
            withLens(camera, at, look.aperture * radius, focus, t.shot.width, t.shot.height, () => shoot(t.shot, t.floor));
            accumulate(t, i);
        }
        quad.show.uniforms.live.value = t.live.texture;
        quad.show.uniforms.sum.value = t.sum.texture;
        quad.show.uniforms.mixed.value = Math.min(1, Math.max(0, (i - FADE_FROM) / (FADE_TO - FADE_FROM)));
        quad.draw(gl, quad.show, null);
        if (moving) return;
        count.current = i + 1;
        if (i >= EXPOSURES) canvas.dataset.settled = "true";
        else invalidate();
    }, 1);

    return <primitive object={floor} />;
}
