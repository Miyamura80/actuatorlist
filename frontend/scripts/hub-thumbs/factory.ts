import * as THREE from "three";
import { M, type Shot, arm, box, cyl, floor, part, shot, torus } from "./lib";

// Manufacturing: a robot line, a milling cell, a press and a whole plant.

const motor = (accent = false) => {
    const g = new THREE.Group();
    g.add(part({ component: "housing", props: { profile: "cup", outer: 47, length: 40, wall: 2, ribs: 24, bolts: 8, bore: 9 } }, M.dark, M.steel));
    const rotor = part({ component: "magnet-ring", props: { poles: 28, outer: 41, inner: 36, length: 20, backIron: 2, backIronSide: "outer" } }, accent ? M.cyan : M.satin, M.steel);
    rotor.position.z = 12;
    const st = part({ component: "lamination-stack", props: { slots: 24, outer: 34, inner: 18, length: 20, teeth: "outer" } }, M.lam);
    st.position.z = 12;
    g.add(rotor, st);
    g.rotation.x = -Math.PI / 2;
    const w = new THREE.Group();
    w.add(g);
    w.scale.setScalar(0.017);
    return w;
};

function conveyor(s: Shot, len: number, y = 0.9, w = 2.2) {
    s.scene.add(box(len, 0.16, w, M.black, [0, y, 0], undefined, 0.05));
    for (const z of [-1, 1]) s.scene.add(box(len, 0.34, 0.12, M.satin, [0, y - 0.02, z * (w / 2 + 0.06)], undefined, 0.03), box(len, 0.03, 0.03, M.glow, [0, y + 0.1, z * (w / 2 + 0.13)], undefined, 0.01));
    for (let x = -len / 2 + 0.25; x < len / 2; x += 0.5) s.scene.add(cyl(0.085, 0.085, w, M.steel, [x, y + 0.08, 0], [Math.PI / 2, 0, 0], 16));
    for (let x = -len / 2 + 1.5; x < len / 2; x += 3.5) for (const z of [-0.95, 0.95]) s.scene.add(box(0.16, y, 0.16, M.dark, [x, y / 2, z]));
}

export function line(): Shot {
    const s = shot([8.4, 6, 12.5], [0.2, 1.9, -0.3], 30);
    floor(s, 0, 24);
    conveyor(s, 22);
    [-7, -4.2, -1.4, 1.4, 4.2, 7].forEach((x, i) => {
        const m = motor(i % 2 === 0);
        m.position.set(x, 1.45, 0);
        s.scene.add(m);
    });
    const held = motor(true);
    held.position.set(-1.4, 2.5, 0);
    s.scene.add(held);
    s.scene.remove(s.scene.children.find((c) => c.position.x === -1.4 && c.position.y === 1.45)!);
    s.scene.add(arm([-1.4, 0, -3.1], [-1.4, 2.9, 0], 2.7, 2.6), arm([4.2, 0, -3.1], [4.2, 2, 0], 2.7, 2.6), arm([-6.9, 0, -3.1], [-6.9, 2, 0], 2.7, 2.6), arm([1.4, 0, 3.4], [1.4, 2, 0], 2.7, 2.6));
    s.bloom = 0.25;
    return s;
}

