import * as THREE from "three";
import { METAL_INVESTORS } from "../../../src/supply-chain/metals/investors";
import { M, type Shot, box, coin, coinStack, cyl, dollar, floor, group, mesh, rod, seeded, shot, torus } from "./lib";

// Metal investors: coins, a vault, banknotes and one very large dollar sign.

// A stack of coins per year, one coin per named deal that year.
export function coins(): Shot {
    const s = shot([3.4, 4.4, 15.5], [0, 1.65, 0], 28);
    floor(s, 0, 22);
    const byYear = new Map<number, number>();
    for (const inv of METAL_INVESTORS) for (const d of inv.deals) byYear.set(d.year, (byYear.get(d.year) ?? 0) + 1);
    const years = [...byYear].sort((a, b) => a[0] - b[0]);
    years.forEach(([, n], i) => {
        const x = (i - (years.length - 1) / 2) * 2.45;
        s.scene.add(coinStack(n, [x, 0, 0], i === years.length - 1 ? M.cyan : M.steel, 31 + i * 7, 1.05));
    });
    const lean = coin(M.cyan, M.black);
    lean.position.set(3.2, 0.95, 1.75);
    lean.rotation.set(1.32, 0, 0.25);
    const flat = coin(M.steel, M.dark);
    flat.position.set(-3.1, 0.11, 2.2);
    s.scene.add(lean, flat);
    return s;
}

export function vault(): Shot {
    const s = shot([3.4, 2, 15.5], [2.15, 1.05, 0], 33);
    floor(s, -2.9, 24);
    // The wall is a frame around a round opening.
    const wall = new THREE.Shape([[-14, -3], [14, -3], [14, 9], [-14, 9]].map(([x, y]) => new THREE.Vector2(x, y)));
    const hole = new THREE.Path();
    hole.absarc(0, 1, 2.9, 0, Math.PI * 2);
    wall.holes.push(hole);
    s.scene.add(mesh(new THREE.ExtrudeGeometry(wall, { depth: 1.4, bevelEnabled: false, curveSegments: 96 }), M.black, [0, 0, -1.4]));
    s.scene.add(torus(3.05, 0.2, M.steel, [0, 1, 0.05]), torus(2.92, 0.05, M.glow, [0, 1, -0.2]));
    // Bullion inside.
    const bar = (x: number, y: number, z: number, m: THREE.Material) => {
        const g = new THREE.CylinderGeometry(0.42, 0.58, 0.42, 4, 1);
        g.rotateY(Math.PI / 4);
        g.scale(2.1, 1, 0.75);
        return mesh(g, m, [x, y, z]);
    };
    for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) for (const z of [-3.4, -4.3]) s.scene.add(bar((i - (4 - r) / 2) * 1.32, -1.6 + r * 0.44, z, (i + r) % 3 === 0 ? M.cyan : M.steel));
    s.scene.add(box(8, 0.3, 4, M.dark, [0, -1.95, -3.6]));
    const inside = new THREE.PointLight("#9ff3ef", 60, 14);
    inside.position.set(0, 2.6, -2.4);
    s.scene.add(inside);
    // The door, swung open on its hinge.
    const door = new THREE.Group();
    const X: [number, number, number] = [Math.PI / 2, 0, 0];
    door.add(cyl(2.85, 2.85, 0.75, M.satin, [2.95, 0, 0], X, 96), cyl(2.45, 2.45, 0.95, M.dark, [2.95, 0, 0], X, 96), torus(2.45, 0.07, M.cyan, [2.95, 0, 0.47]));
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const c = Math.cos(a), n = Math.sin(a);
        door.add(rod([2.95 + c * 2.7, n * 2.7, 0], [2.95 + c * 3.15, n * 3.15, 0], 0.13, M.steel), cyl(0.09, 0.09, 0.1, M.steel, [2.95 + c * 2.65, n * 2.65, 0.4], X, 16));
    }
    door.add(cyl(0.45, 0.45, 0.8, M.steel, [2.95, 0, 0.6], X), torus(1.25, 0.1, M.steel, [2.95, 0, 1]));
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        door.add(rod([2.95, 0, 1], [2.95 + Math.cos(a) * 1.25, Math.sin(a) * 1.25, 1], 0.07, M.steel));
    }
    door.position.set(3.2, 1, 0.5);
    door.rotation.y = -0.75;
    s.scene.add(door);
    s.bloom = 0.3;
    return s;
}

// A banknote face, drawn once and shared by every note.
function noteTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 440;
    const x = c.getContext("2d")!;
    x.fillStyle = "#8fbfbd";
    x.fillRect(0, 0, 1024, 440);
    x.strokeStyle = "#143534";
    x.lineWidth = 8;
    x.strokeRect(24, 24, 976, 392);
    x.lineWidth = 2;
    x.strokeRect(40, 40, 944, 360);
    for (let k = 0; k < 26; k++) {
        x.beginPath();
        x.ellipse(512, 220, 60 + k * 11, 34 + k * 5.4, 0, 0, Math.PI * 2);
        x.globalAlpha = 0.45;
        x.stroke();
    }
    x.globalAlpha = 1;
    x.fillStyle = "#143534";
    x.beginPath();
    x.arc(512, 220, 122, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#a9dbd8";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = "700 190px sans-serif";
    x.fillText("$", 512, 228);
    x.fillStyle = "#143534";
    x.font = "700 74px sans-serif";
    for (const [px, py] of [[120, 96], [904, 96], [120, 346], [904, 346]] as const) x.fillText("$", px, py);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
}

export function notes(): Shot {
    const s = shot([5.2, 6.2, 11.5], [0, 1.05, 0], 28);
    floor(s, 0, 22);
    const face = new THREE.MeshStandardMaterial({ map: noteTexture(), roughness: 0.75, metalness: 0 });
    const edge = new THREE.MeshStandardMaterial({ color: "#6d8f8e", roughness: 0.9 });
    const lines = new THREE.MeshStandardMaterial({ color: "#3e5655", roughness: 0.9 });
    const bundle = (x: number, y: number, z: number, r: number) => {
        const g = new THREE.Group();
        const b = mesh(new THREE.BoxGeometry(2.6, 0.5, 1.12), edge);
        b.material = [edge, edge, face, face, edge, edge] as unknown as THREE.Material;
        g.add(b);
        for (let i = 1; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(2.606, 0.008, 1.126), lines, [0, -0.25 + i * 0.056, 0]));
        g.add(mesh(new THREE.BoxGeometry(0.42, 0.515, 1.14), M.black, [0.72, 0, 0]), mesh(new THREE.BoxGeometry(0.06, 0.518, 1.143), M.cyan, [0.72, 0, 0]));
        g.position.set(x, y, z);
        g.rotation.y = r;
        return g;
    };
    const rnd = seeded(17);
    const heights = [[3, 5, 4], [2, 4, 5], [1, 2, 3]];
    heights.forEach((row, zi) => row.forEach((n, xi) => {
        for (let k = 0; k < n; k++) s.scene.add(bundle((xi - 1) * 2.75, 0.26 + k * 0.52, (zi - 1) * -1.3 * -1, (rnd() - 0.5) * 0.09));
    }));
    s.scene.add(coinStack(4, [-3.4, 0, 2.9], M.cyan, 3, 0.62), coinStack(2, [-1.9, 0, 3.3], M.steel, 5, 0.62));
    return s;
}

// The big sign, with a coin at its feet for every investor on file.
export function sign(): Shot {
    const s = shot([-3.6, 2.6, 14], [0, 2.35, 0], 30);
    floor(s, 0, 24);
    const big = dollar(5, 0.85, M.steel);
    big.position.set(0, 2.62, 0);
    big.rotation.y = 0.28;
    s.scene.add(big);
    s.scene.add(cyl(2, 2.15, 0.22, M.black, [0, 0.11, 0]), torus(2.02, 0.035, M.glow, [0, 0.23, 0], [Math.PI / 2, 0, 0]));
    const rnd = seeded(41);
    const placed: [number, number][] = [];
    for (let i = 0; i < METAL_INVESTORS.length; i++) {
        let x = 0, z = 0;
        for (let t = 0; t < 400; t++) {
            x = (rnd() - 0.5) * 13;
            z = -2.4 + rnd() * 7;
            if (Math.hypot(x, z) > 2.75 && placed.every(([a, b]) => Math.hypot(a - x, b - z) > 1)) break;
        }
        placed.push([x, z]);
        const c = coin(i % 3 === 0 ? M.cyan : M.satin, M.black);
        s.scene.add(group([x, 0.07, z], [0, rnd() * 6, 0], 0.48, c));
    }
    s.bloom = 0.3;
    return s;
}
