import * as THREE from "three";
import { M, type Shot, arm, box, cyl, floor, group, mesh, part, rod, seeded, shot, torus } from "./lib";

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

export function milling(): Shot {
    const s = shot([5.6, 4.6, 11.5], [0.5, 2.15, 0], 32);
    floor(s, 0, 20);
    s.scene.add(box(9, 0.5, 4.6, M.dark, [0, 0.25, 0]));
    for (let z = -1.6; z <= 1.7; z += 0.8) s.scene.add(box(9.02, 0.1, 0.16, M.black, [0, 0.48, z], undefined, 0.02));
    // The workpiece: a ring gear on its chuck.
    s.scene.add(cyl(1.9, 2, 0.5, M.satin, [0, 0.75, 0]));
    const gear = part({ component: "circular-spline", props: { teeth: 60, module: 0.65, width: 14, outer: 29 } }, M.steel);
    gear.scale.setScalar(0.068);
    gear.rotation.x = -Math.PI / 2;
    gear.position.y = 1.47;
    s.scene.add(gear);
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.9;
        s.scene.add(box(0.75, 0.6, 0.55, M.dark, [Math.cos(a) * 2.2, 1.15, Math.sin(a) * 2.2], [0, -a, 0]));
    }
    // Spindle and cutter at the bore wall.
    const hob = part({ component: "hob", props: { radius: 8, length: 16, gashes: 9, lead: 4 } }, M.cyan);
    hob.scale.setScalar(0.062);
    hob.rotation.x = Math.PI / 2;
    hob.position.set(0.72, 1.6, 0);
    s.scene.add(hob, cyl(0.3, 0.42, 0.75, M.steel, [0.72, 2.6, 0]), cyl(0.72, 0.5, 0.5, M.satin, [0.72, 3.2, 0]), cyl(0.95, 0.95, 1.9, M.shell, [0.72, 4.4, 0]), cyl(0.97, 0.97, 0.08, M.glow, [0.72, 3.62, 0]));
    s.scene.add(box(2.6, 2.6, 2, M.black, [0.72, 5.2, -1.4]), box(3.4, 7, 1.4, M.dark, [0.72, 3.5, -3]));
    for (const side of [-1, 1]) s.scene.add(rod([0.72 + side * 0.95, 3.9, 0.3], [0.72 + side * 0.42, 2.3, 0.45], 0.06, M.satin));
    // Chips and sparks thrown off the cut.
    const rnd = seeded(23);
    for (let i = 0; i < 150; i++) {
        const a = -0.7 + rnd() * 1.6;
        const d = 0.3 + rnd() * 3.4;
        const y = 1.9 + d * (0.55 + rnd() * 0.5) - d * d * 0.2;
        if (y < 0.55) continue;
        const L = 0.05 + rnd() * 0.16;
        s.scene.add(rod([1.3 + Math.cos(a) * d, y, Math.sin(a) * d + 0.4], [1.3 + Math.cos(a) * (d + L), y + L * (0.8 - d * 0.4), Math.sin(a) * (d + L) + 0.4], 0.012, M.glow));
    }
    const hot = new THREE.PointLight("#a8f7f3", 4, 7);
    hot.position.set(1.5, 2.2, 0.8);
    s.scene.add(hot);
    s.bloom = 0.5;
    return s;
}

// A hydraulic press over glowing magnet blanks.
export function press(): Shot {
    const s = shot([6, 4.4, 14.5], [0.7, 3.2, 0], 32);
    floor(s, 0, 22);
    s.scene.add(box(6, 0.8, 3.6, M.dark, [0, 0.4, 0]), box(6, 1.1, 3.4, M.dark, [0, 5.7, 0]), box(6.02, 0.07, 3.42, M.glow, [0, 5.25, 0], undefined, 0.02));
    for (const x of [-2.5, 2.5]) for (const z of [-1.2, 1.2]) s.scene.add(cyl(0.21, 0.21, 5, M.steel, [x, 3, z]), cyl(0.36, 0.36, 0.35, M.satin, [x, 0.95, z], undefined, 6), cyl(0.36, 0.36, 0.3, M.satin, [x, 6.4, z], undefined, 6));
    s.scene.add(cyl(0.95, 0.95, 1.5, M.steel, [0, 4.6, 0]), cyl(1.25, 1.25, 0.9, M.black, [0, 6.6, 0]), box(5.6, 0.55, 3, M.satin, [0, 3.65, 0]), box(3.4, 0.45, 1.9, M.steel, [0, 3.15, 0]));
    s.scene.add(box(3.8, 0.35, 2.3, M.steel, [0, 0.98, 0]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const m = part({ component: "arc-segment", props: { outer: 14, inner: 10, angle: 0.9, length: 11 } as never }, i === 1 && j === 1 ? M.glow : M.cyan);
        const g = group([(i - 1.5) * 0.85, 1.18, (j - 0.5) * 0.95], [0, Math.PI / 2, 0], 0.065, m);
        m.rotation.set(0, 0, Math.PI / 2 - 0.45);
        m.position.set(0, -9, 0);
        s.scene.add(g);
    }
    const hot = new THREE.PointLight("#7de6e2", 14, 7);
    hot.position.set(0, 2.3, 0.6);
    s.scene.add(hot);
    // Feed belt on the right, finished parts out.
    for (let i = 0; i < 4; i++) s.scene.add(box(0.7, 0.25, 1, i % 2 ? M.cyan : M.satin, [4.3 + i * 1.25, 1.0, 0]));
    s.scene.add(box(8, 0.2, 1.7, M.black, [7.1, 0.78, 0]), box(8, 0.8, 1.2, M.dark, [7.1, 0.35, 0]));
    s.bloom = 0.35;
    return s;
}

// The plant from above, roof lifted off one bay.
export function plant(): Shot {
    const s = shot([9.5, 10.5, 15.5], [1.2, 1.3, -0.2], 31);
    floor(s, 0, 34);
    const W = 10, D = 6.4, H = 2.4;
    s.scene.add(box(W + 1, 0.12, D + 1, M.dark, [0, 0.06, 0]), box(W, H, 0.14, M.satin, [0, H / 2, -D / 2]), box(0.14, H, D, M.satin, [-W / 2, H / 2, 0]));
    // Sawtooth roof over the back half.
    const tooth = new THREE.Shape([[0, 0], [1.66, 0], [1.66, 0.12], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (let i = 0; i < 6; i++) {
        const x = -W / 2 + i * 1.667;
        s.scene.add(mesh(new THREE.ExtrudeGeometry(tooth, { depth: 2.7, bevelEnabled: false }), M.lam, [x, H, -D / 2]), box(0.05, 0.62, 2.4, M.glowSoft, [x - 0.02, H + 0.45, -D / 2 + 1.35], undefined, 0.01));
    }
    for (const x of [-3.7, -2.6]) s.scene.add(cyl(0.28, 0.36, 5.6, M.shell, [x, 2.8, -D / 2 - 0.9]), cyl(0.3, 0.3, 0.16, M.cyan, [x, 5.3, -D / 2 - 0.9]));
    // Two lines on the open floor.
    for (const z of [0.2, 2.1]) {
        s.scene.add(box(8.8, 0.34, 0.75, M.dark, [0.2, 0.3, z]), box(8.8, 0.03, 0.04, M.glow, [0.2, 0.48, z + 0.36], undefined, 0.01));
        for (let i = 0; i < 9; i++) {
            const m = motor(i % 2 === 0);
            m.scale.setScalar(0.0085);
            m.position.set(-3.8 + i, 0.6, z);
            s.scene.add(m);
        }
    }
    for (const x of [-3.3, -0.8, 1.7, 4.1]) s.scene.add(group([x, 0.1, 1.15], [0, 0, 0], 0.32, arm([0, 0, 0], [0.4, 1.2, 2.7], 2.5, 2.4)));
    s.scene.add(torus(0.5, 0.03, M.glow, [4.1, 0.14, -1.2], [Math.PI / 2, 0, 0]));
    // A truck at the dock.
    const truck = new THREE.Group();
    truck.add(box(2.8, 1.25, 1.15, M.shell, [0, 0.95, 0]), box(0.9, 0.95, 1.1, M.cyan, [1.95, 0.8, 0]), box(0.1, 0.36, 0.9, M.black, [2.38, 0.98, 0]));
    for (const x of [-0.9, 0.2, 1.95]) for (const z of [-0.5, 0.5]) truck.add(cyl(0.25, 0.25, 0.2, M.black, [x, 0.25, z], [Math.PI / 2, 0, 0], 24));
    truck.position.set(7.4, 0, -0.6);
    s.scene.add(truck);
    s.bloom = 0.3;
    return s;
}
