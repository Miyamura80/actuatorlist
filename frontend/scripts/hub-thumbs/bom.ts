import * as THREE from "three";
import { BOM_CASES, caseScene } from "../../../src/supply-chain/bom";
import type { ExplodeSceneSpec, PartSpec } from "../../../src/supply-chain/scenes/spec";
import { M, type Mat, type Shot, coinStack, floor, part, shot } from "./lib";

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

