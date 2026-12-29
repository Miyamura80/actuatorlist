import * as THREE from "three";
import { BOM_CASES, caseScene } from "../../../src/supply-chain/bom";
import type { ExplodeSceneSpec, PartSpec } from "../../../src/supply-chain/scenes/spec";
import { M, type Mat, type Shot, box, coinStack, floor, part, shot } from "./lib";

// Bill of materials: the teardowns' own parts beside what they cost.

const caseOf = (slug: string) => {
    const c = BOM_CASES.find((x) => x.slug === slug);
    if (!c) throw new Error(`No teardown ${slug}`);
    return { c, scene: caseScene(c) };
};

const finish = (p: PartSpec): Mat => {
    if (p.accent || p.component === "winding-coils") return p.accent ? M.cyan : M.cyanDim;
    if (p.component === "pcb") return M.cyanDim;
    if (p.component === "housing") return M.dark;
    if (p.component === "lamination-stack") return M.lam;
    if (p.component === "magnet-ring") return M.part;
    return M.part;
};

const make = (scene: ExplodeSceneSpec, id: string, at: THREE.Vector3) => {
    const p = scene.parts.find((x) => x.id === id);
    if (!p) throw new Error(`No part ${id}`);
    const g = part(p, finish(p), p.component === "winding-coils" ? M.cyan : p.component === "magnet-ring" ? M.cyanDim : M.satin);
    g.position.copy(at);
    return g;
};

// Parts strung along one axis at the given spots (mm), as an exploded view.
function strung(slug: string, spots: [string, number][], scale: number) {
    const { scene } = caseOf(slug);
    const g = new THREE.Group();
    for (const [id, z] of spots) g.add(make(scene, id, new THREE.Vector3(0, 0, z)));
    g.scale.setScalar(scale);
    g.rotation.y = Math.PI / 2;
    return g;
}

// The four priced groups of the Optimus actuator, left to right.
export function exploded(): Shot {
    const s = shot([-5, 5, 17.5], [-0.25, -0.15, 0], 27);
    floor(s, -1.9, 26);
    const g = strung("optimus-linear", [
        ["deep-groove-bearing", -142], ["position-sensor", -124],
        ["stator-winding", -86], ["stator-core", -86], ["rotor", -40],
        ["screw-shaft", 48], ["rollers", 44], ["nut", 84], ["four-point-bearing", 134], ["force-sensor", 156],
    ], 0.046);
    s.scene.add(g);
    return s;
}

// Each priced group standing on coins stacked to its cost: one per $20.
export function pedestals(): Shot {
    const s = shot([1.6, 5, 17], [0, 2.75, 0], 29);
    floor(s, 0, 24);
    const { c, scene } = caseOf("optimus-linear");
    const show: Record<string, [string, number][]> = {
        "roller-screw": [["screw-shaft", 0], ["rollers", 25], ["nut", 48]],
        "force-sensor": [["force-sensor", 0]],
        "frameless-motor": [["stator-core", 0], ["stator-winding", 0], ["rotor", 0]],
        "other-parts": [["four-point-bearing", 0], ["position-sensor", 16]],
    };
    const priced = [...(c.root.children ?? [])].sort((a, b) => (b.unitCost?.value ?? 0) - (a.unitCost?.value ?? 0));
    priced.forEach((n, i) => {
        const count = Math.max(1, Math.round((n.unitCost?.value ?? 0) / 20));
        const x = (i - (priced.length - 1) / 2) * 3.5;
        s.scene.add(coinStack(count, [x, 0, 0], i === 0 ? M.cyan : M.steel, 5 + i, 1.15));
        const g = new THREE.Group();
        for (const [id, z] of show[n.id] ?? []) g.add(make(scene, id, new THREE.Vector3(0, 0, z)));
        const big = n.id === "roller-screw";
        g.scale.setScalar(big ? 0.03 : n.id === "frameless-motor" ? 0.043 : 0.058);
        if (big) g.rotation.set(0, 1.15, 0);
        else g.rotation.set(-1.05, 0.12, 0);
        const b = new THREE.Box3().setFromObject(g, true);
        g.position.set(x, count * 0.22 * 1.15 + 0.15 - b.min.y, 0);
        s.scene.add(g);
    });
    return s;
}

// The strain-wave joint's parts laid out flat, seen from above.
export function layout(): Shot {
    const s = shot([0, 17, 6.2], [0, 0, 0.1], 30);
    floor(s, 0, 40, "#0f1415");
    const { scene } = caseOf("harmonic-frameless");
    const spots: [string, number, number][] = [
        ["wave-generator", -6.1, -1.9], ["circular-spline", -3.9, -1.9], ["flexspline", -6.1, 0.9],
        ["stator-core", 0, -1.6], ["stator-winding", 0, -1.6], ["rotor", 0, 1.75],
        ["crossed-roller-bearing", 3.9, -1.9], ["brake", 6.2, -1.9], ["driver-board", 6.1, 0.8],
    ];
    for (const [id, x, z] of spots) {
        const g = make(scene, id, new THREE.Vector3());
        g.scale.setScalar(0.042);
        g.rotation.x = -Math.PI / 2;
        const b = new THREE.Box3().setFromObject(g, true);
        g.position.set(x, 0.02 - b.min.y, z);
        s.scene.add(g);
    }
    for (const x of [-2.15, 2.1]) s.scene.add(box(0.03, 0.02, 7.6, M.glowSoft, [x, 0.01, -0.2], undefined, 0.005));
    s.scene.add(coinStack(2, [-3.9, 0, 1], M.cyan, 4, 0.8), coinStack(1, [3.9, 0, 1], M.cyan, 8, 0.8));
    return s;
}

// The same four groups as price tags on a shelf, dearest first.
export function column(): Shot {
    const s = shot([0, 2.6, 17], [0, 0.55, 0], 27);
    const { scene } = caseOf("optimus-linear");
    const rows: [string, number][][] = [
        [["screw-shaft", 0], ["rollers", 25], ["nut", 50]],
        [["force-sensor", 0]],
        [["four-point-bearing", -9], ["position-sensor", 14]],
        [["stator-core", -20], ["stator-winding", -20], ["rotor", 26]],
    ];
    rows.forEach((r, i) => {
        const g = new THREE.Group();
        for (const [id, z] of r) g.add(make(scene, id, new THREE.Vector3(0, 0, z)));
        g.scale.setScalar(i === 0 ? 0.031 : i === 3 ? 0.045 : 0.062);
        g.rotation.set(0.42, i === 0 ? 1.2 : 0.75, 0);
        g.position.set((i % 2 ? 1 : -1) * 3.6, i < 2 ? 2.6 : -1.45, 0);
        s.scene.add(g);
    });
    return s;
}
