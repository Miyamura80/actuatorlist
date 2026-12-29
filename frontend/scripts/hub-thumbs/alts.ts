import * as THREE from "three";
import { M, type Shot, box, cyl, group, mesh, part, rod, shot, torus } from "./lib";

// Alternatives: one object for each of the four families.

// Synchronous-reluctance motor: slotted rotor, no magnets.
function motor() {
    const g = new THREE.Group();
    g.add(part({ component: "lamination-stack", props: { slots: 24, outer: 40, inner: 25, length: 30, teeth: "inner" } }, M.lam));
    g.add(part({ component: "winding-coils", props: { slots: 24, outer: 40, inner: 25, length: 30, teeth: "inner" } }, M.cyan));
    const r = part({ component: "rotor-core", props: { kind: "flux-barrier", poles: 4, outer: 24, inner: 7, length: 34 } }, M.lam);
    r.position.z = 5;
    g.add(r, part({ component: "cylinder", props: { radius: 6.5, length: 74 } }, M.steel));
    g.scale.setScalar(0.04);
    return g;
}

// Braided pneumatic muscle, bulging mid-contraction.
function muscle() {
    const g = new THREE.Group();
    const L = 3.6;
    const R = (y: number) => 0.3 + 0.42 * Math.pow(Math.cos((y / L) * Math.PI), 0.8);
    const pts = Array.from({ length: 60 }, (_, i) => -L / 2 + (i / 59) * L);
    g.add(mesh(new THREE.LatheGeometry(pts.map((y) => new THREE.Vector2(Math.max(0.28, R(y)) - 0.03, y)), 64), M.black));
    for (const hand of [-1, 1]) for (let k = 0; k < 14; k++) {
        const c = pts.map((y) => {
            const a = (k / 14) * Math.PI * 2 + (hand * y * 2.1);
            const r = Math.max(0.28, R(y));
            return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        });
        g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 90, 0.03, 8), M.cyan));
    }
    for (const e of [-1, 1]) g.add(cyl(0.36, 0.36, 0.5, M.steel, [0, e * (L / 2 + 0.1), 0]), cyl(0.2, 0.2, 0.4, M.satin, [0, e * (L / 2 + 0.5), 0]), torus(0.2, 0.07, M.steel, [0, e * (L / 2 + 0.85), 0]));
    return g;
}

function hydraulic() {
    const g = new THREE.Group();
    g.add(cyl(0.62, 0.62, 2.5, M.dark, [0, -0.8, 0]), cyl(0.7, 0.7, 0.35, M.satin, [0, 0.5, 0]), cyl(0.7, 0.7, 0.35, M.satin, [0, -2.05, 0]), cyl(0.3, 0.3, 1.9, M.cyan, [0, 1.5, 0]), torus(0.32, 0.13, M.steel, [0, 2.55, 0]), torus(0.32, 0.13, M.steel, [0, -2.5, 0]));
    g.add(rod([0.85, -1.9, 0], [0.85, 0.5, 0], 0.09, M.steel), box(0.45, 0.35, 0.4, M.satin, [0.75, 0.5, 0]), box(0.45, 0.35, 0.4, M.satin, [0.75, -1.9, 0]));
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        g.add(rod([Math.cos(a) * 0.66, -2.1, Math.sin(a) * 0.66], [Math.cos(a) * 0.66, 0.6, Math.sin(a) * 0.66], 0.05, M.steel));
    }
    return g;
}

function cycloid() {
    const g = new THREE.Group();
    const p = { lobes: 11, radius: 34, eccentricity: 1.7, pinRadius: 3.4, thickness: 9, holes: 6 };
    g.add(part({ component: "cycloid-disc", props: p }, M.cyan));
    const pins = part({ component: "cycloid-disc", props: { ...p, pinsOnly: true, thickness: 13 } }, M.steel);
    g.add(pins, part({ component: "ring", props: { outer: 45, inner: 38.5, length: 16 } }, M.dark), part({ component: "cylinder", props: { radius: 5, length: 34 } }, M.steel));
    g.scale.setScalar(0.043);
    return g;
}

// Four portraits, framed close: rendered one by one and tiled by the script.
function portrait(o: THREE.Object3D, dist: number, y = 0): Shot {
    const s = shot([3.2 * (dist / 9), 2.3 * (dist / 9), dist], [0, y, 0], 28);
    s.scene.add(o);
    return s;
}
export const quad = [
    () => portrait(group([0, 0, 0], [0, 0.35, 0], 1, motor()), 8.2),
    () => portrait(group([0, 0, 0], [0, 0, 1.15], 1, muscle()), 9.5),
    () => portrait(group([0.2, 0, 0], [0, 0.4, -1.1], 1, hydraulic()), 10.5),
    () => portrait(group([0, 0, 0], [0, 0.05, 0], 1, cycloid()), 8.6),
];

