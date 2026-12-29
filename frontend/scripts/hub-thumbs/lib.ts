import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { PartShape } from "../../../src/supply-chain/scenes/spec";
import { buildPart } from "../../src/three/parts";

// Shared props for the /sc thumbnail renders: physically based metals in the
// site's black, grey and cyan, a dark studio, and the 3D kit's real parts.

export type V3 = [number, number, number];
export type Mat = THREE.Material;

const std = (color: string, metalness: number, roughness: number, more: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide, ...more });

export const M = {
    lam: std("#8b9698", 0.45, 0.5),
    steel: std("#aeb8ba", 1, 0.28),
    satin: std("#7d8789", 1, 0.42),
    dark: std("#3a4245", 0.6, 0.45),
    part: std("#c3cccd", 0.55, 0.34),
    black: std("#121617", 0.6, 0.5),
    shell: std("#c9d1d2", 0.25, 0.42),
    cyan: std("#6fdcd8", 0.55, 0.28),
    cyanDim: std("#2f7a78", 0.7, 0.35),
    glow: std("#000000", 0, 1, { emissive: "#7de6e2", emissiveIntensity: 1.5 }),
    glowSoft: std("#000000", 0, 1, { emissive: "#3f9f9c", emissiveIntensity: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#9fe9e6", metalness: 0, roughness: 0.08, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
};

export interface Shot {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    bloom?: number;
}

export function shot(pos: V3, target: V3, fov = 28): Shot {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#000000");
    const camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 500);
    camera.position.set(...pos);
    camera.lookAt(...target);
    const key = new THREE.DirectionalLight("#ffffff", 2.6);
    key.position.set(target[0] - 8, target[1] + 14, target[2] + 9);
    key.target.position.set(...target);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.5, far: 60 });
    const rim = new THREE.DirectionalLight("#7de6e2", 1.5);
    rim.position.set(target[0] + 9, target[1] + 5, target[2] - 10);
    rim.target.position.set(...target);
    // Fill from beside the camera so faces turned to it never go black.
    const fill = new THREE.DirectionalLight("#e8f3f3", 1.5);
    fill.position.set(pos[0] + 3, pos[1] + 1.5, pos[2]);
    fill.target.position.set(...target);
    scene.add(key, key.target, rim, rim.target, fill, fill.target);
    return { scene, camera };
}

// A dark floor that fades to black before its edge shows.
export function floor(s: Shot, y = 0, fade = 26, color = "#050707") {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std(color, 0, 0.95, { envMapIntensity: 0.35 }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    s.scene.add(mesh);
    s.scene.fog = new THREE.Fog("#000000", fade * 0.75, fade * 1.7);
}

export function mesh(geometry: THREE.BufferGeometry, material: Mat, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true;
    return m;
}
export const box = (w: number, h: number, d: number, mat: Mat, pos?: V3, rot?: V3, r = 0.06) =>
    mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, pos, rot);
export const cyl = (r0: number, r1: number, h: number, mat: Mat, pos?: V3, rot?: V3, seg = 64) =>
    mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, pos, rot);
export const ball = (r: number, mat: Mat, pos?: V3) => mesh(new THREE.SphereGeometry(r, 48, 32), mat, pos);
export const torus = (r: number, t: number, mat: Mat, pos?: V3, rot?: V3) => mesh(new THREE.TorusGeometry(r, t, 24, 96), mat, pos, rot);
export const lathe = (pts: [number, number][], mat: Mat, pos?: V3, rot?: V3) =>
    mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72), mat, pos, rot);

export function rod(a: V3, b: V3, r: number, mat: Mat) {
    const va = new THREE.Vector3(...a);
    const d = new THREE.Vector3(...b).sub(va);
    const m = cyl(r, r, d.length(), mat, undefined, undefined, 32);
    m.position.copy(va).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
}

export function group(pos: V3, rot: V3, scale: number, ...children: THREE.Object3D[]) {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.set(...rot);
    g.scale.setScalar(scale);
    g.add(...children);
    return g;
}

// A dollar sign, `size` tall, facing +Z.
export function dollar(size: number, depth: number, mat: Mat) {
    const pts: [number, number][] = [
        [0.25, 0.2], [0.17, 0.32], [0, 0.365], [-0.18, 0.32], [-0.25, 0.19], [-0.17, 0.065],
        [0, 0], [0.17, -0.065], [0.25, -0.19], [0.18, -0.32], [0, -0.365], [-0.17, -0.32], [-0.25, -0.2],
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const g = new THREE.Group();
    g.add(mesh(new THREE.TubeGeometry(curve, 120, 0.062, 20), mat));
    for (const p of [pts[0]!, pts[pts.length - 1]!]) g.add(ball(0.062, mat, [p[0], p[1], 0]));
    g.add(cyl(0.04, 0.04, 1, mat, undefined, undefined, 24));
    g.scale.set(size, size, depth / 0.124);
    return g;
}

// Flat lettering on a surface.
export function decal(value: string, w: number, h: number, color: string) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.round((512 * h) / w);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.font = `600 ${c.height * 0.72}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(value, c.width / 2, c.height * 0.54);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true }));
}

// A real part from the site's 3D kit, in millimetres around its Z axis.
export function part(shape: PartShape, mat: Mat, alt: Mat = M.dark) {
    const g = new THREE.Group();
    for (const p of buildPart(shape)) {
        if (p.tone === "lines") continue;
        const m = p.tone === "alt" ? alt : mat;
        if (p.matrices) {
            const inst = new THREE.InstancedMesh(p.geometry, m, p.matrices.length);
            p.matrices.forEach((x, i) => inst.setMatrixAt(i, x));
            inst.castShadow = inst.receiveShadow = true;
            g.add(inst);
        } else g.add(mesh(p.geometry, m));
    }
    return g;
}

// Repeatable scatter: the same picture on every run.
export function seeded(seed: number) {
    let a = seed;
    return () => {
        a = (a * 16807) % 2147483647;
        return a / 2147483647;
    };
}

export function stars(s: Shot, n: number, seed: number, size = 0.16) {
    const rnd = seeded(seed);
    const pts: number[] = [];
    const dir = s.camera.getWorldDirection(new THREE.Vector3());
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir);
    for (let i = 0; i < n; i++) {
        const p = s.camera.position.clone().addScaledVector(dir, 90).addScaledVector(right, (rnd() - 0.5) * 110).addScaledVector(up, (rnd() - 0.5) * 64);
        pts.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    s.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#a9c4c4", size, fog: false })));
}

// A struck coin with a raised rim, reeded edge and dollar sign.
export function coin(mat: Mat, sign: Mat) {
    const g = new THREE.Group();
    g.add(cyl(0.94, 0.94, 0.16, mat), torus(0.93, 0.055, mat, [0, 0.07, 0], [Math.PI / 2, 0, 0]), torus(0.93, 0.055, mat, [0, -0.07, 0], [Math.PI / 2, 0, 0]));
    const reeds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.15, 0.035), mat, 60);
    const o = new THREE.Object3D();
    for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        o.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
        o.rotation.y = -a;
        o.updateMatrix();
        reeds.setMatrixAt(i, o.matrix);
    }
    g.add(reeds);
    for (const side of [1, -1]) {
        const t = dollar(1.25, 0.06, sign);
        t.rotation.x = (-side * Math.PI) / 2;
        t.position.y = side * 0.09;
        g.add(t);
    }
    return g;
}

export function coinStack(count: number, pos: V3, mat: Mat, seed: number, r = 1) {
    const rnd = seeded(seed);
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
        const c = coin(mat, mat === M.cyan ? M.black : M.dark);
        c.position.set((rnd() - 0.5) * 0.08, 0.11 + i * 0.22, (rnd() - 0.5) * 0.08);
        c.rotation.y = (rnd() - 0.5) * 0.7;
        g.add(c);
    }
    g.position.set(...pos);
    g.scale.set(r, r, r);
    return g;
}

// A six-axis style arm: slim links, round joints, two-finger gripper, posed
// so the gripper hangs straight down over `target`.
export function arm(base: V3, target: V3, L1 = 3, L2 = 2.8, accent: Mat = M.cyan) {
    const g = new THREE.Group();
    const dx = target[0] - base[0];
    const dz = target[2] - base[2];
    const yaw = Math.atan2(dz, dx);
    const reach = Math.hypot(dx, dz);
    const sh = 1.5;
    const wristY = target[1] + 1.35 - base[1] - sh;
    const d = Math.min(Math.hypot(reach, wristY), L1 + L2 - 0.05);
    const a1 = Math.atan2(wristY, reach) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const at = (r: number, y: number): V3 => [base[0] + Math.cos(yaw) * r, base[1] + y, base[2] + Math.sin(yaw) * r];
    const S = at(0, sh);
    const E = at(Math.cos(a1) * L1, sh + Math.sin(a1) * L1);
    const W = at(reach, sh + wristY);
    const side: V3 = [0, -yaw, 0];
    const joint = (p: V3, r: number, w: number) => {
        const j = new THREE.Group();
        j.add(cyl(r, r, w, M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]), cyl(r * 0.78, r * 0.78, w + 0.08, accent, [0, 0, 0], [Math.PI / 2, 0, 0]), cyl(r * 0.45, r * 0.45, w + 0.14, M.black, [0, 0, 0], [Math.PI / 2, 0, 0]));
        j.position.set(...p);
        j.rotation.set(...side);
        return j;
    };
    g.add(cyl(0.85, 0.95, 0.35, M.dark, at(0, 0.17)), cyl(0.6, 0.7, 0.9, M.shell, at(0, 0.8)));
    g.add(rod(S, E, 0.3, M.shell), rod(E, W, 0.24, M.shell));
    g.add(joint(S, 0.58, 0.95), joint(E, 0.46, 0.8), joint(W, 0.34, 0.62));
    const hand = new THREE.Group();
    hand.add(cyl(0.2, 0.2, 0.55, M.shell, [0, -0.45, 0]), box(0.95, 0.24, 0.4, M.dark, [0, -0.75, 0]));
    for (const s of [-1, 1]) hand.add(box(0.13, 0.62, 0.3, M.satin, [s * 0.36, -1.1, 0]));
    hand.position.set(...W);
    hand.rotation.set(...side);
    g.add(hand);
    return g;
}
