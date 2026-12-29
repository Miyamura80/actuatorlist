import * as THREE from "three";
import { METAL_STARTUPS, startupRaised } from "../../../src/supply-chain/metals/startups";
import { M, type Mat, type Shot, box, cyl, group, lathe, mesh, part, rod, seeded, shot, stars, torus } from "./lib";

// Metal startups: launch, orbit and off-world mining.

// A slim two-stage rocket, 6 units tall from its engine bells, base at y = 0.
function rocket(body: Mat = M.shell, trim: Mat = M.cyan) {
    const g = new THREE.Group();
    g.add(lathe([[0, 6.3], [0.05, 6.28], [0.2, 5.95], [0.38, 5.45], [0.5, 4.85], [0.55, 4.2], [0.55, 0.55], [0.5, 0.42], [0, 0.42]], body));
    g.add(cyl(0.56, 0.56, 0.42, M.black, [0, 3.55, 0]), cyl(0.565, 0.565, 0.1, trim, [0, 3.9, 0]), cyl(0.565, 0.565, 0.1, trim, [0, 1.0, 0]));
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const fin = new THREE.Shape([[0, 0], [0.62, -0.5], [0.62, 0.15], [0, 1.25]].map(([x, y]) => new THREE.Vector2(x, y)));
        const f = mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.07, bevelEnabled: false }), M.dark, [Math.cos(a) * 0.52, 0.55, Math.sin(a) * 0.52], [0, -a, 0]);
        const grid = box(0.34, 0.3, 0.05, M.satin, [Math.cos(a) * 0.72, 3.4, Math.sin(a) * 0.72], [0, -a, 0], 0.01);
        g.add(f, grid);
    }
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(lathe([[0.07, 0.45], [0.08, 0.3], [0.15, 0.05], [0.165, 0]], M.satin, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]));
    }
    g.add(cyl(0.13, 0.13, 0.06, M.glow, [0, 4.4, 0.55], [Math.PI / 2, 0, 0], 24));
    return g;
}

const additive = (color: string, opacity: number) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

// Exhaust: nested cones fading downward.
function plume(len: number, r = 0.42) {
    const g = new THREE.Group();
    const layers: [number, number, string, number][] = [[1, 1, "#1d6f6c", 0.28], [0.75, 0.72, "#4fc9c4", 0.4], [0.5, 0.45, "#c3fffd", 0.75]];
    for (const [lr, ll, color, o] of layers) {
        const L = len * ll;
        const geo = new THREE.ConeGeometry(r * lr, L, 48, 24, true);
        geo.rotateX(Math.PI);
        geo.translate(0, -L / 2, 0);
        const pos = geo.getAttribute("position");
        const col: number[] = [];
        for (let i = 0; i < pos.count; i++) {
            const k = Math.pow(Math.max(0, 1 + pos.getY(i) / L), 1.4);
            col.push(k, k, k);
        }
        geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        const mat = additive(color, o);
        mat.vertexColors = true;
        g.add(new THREE.Mesh(geo, mat));
    }
    return g;
}



// One rocket per startup, climbing as high as the money it has raised.
export function fleet(): Shot {
    const s = shot([0, 5.2, 24], [0, 5, 0], 30);
    stars(s, 240, 21);
    const raised = METAL_STARTUPS.map(startupRaised).sort((a, b) => a - b);
    const max = raised[raised.length - 1] ?? 1;
    raised.forEach((v, i) => {
        const x = (i - (raised.length - 1) / 2) * 1.78;
        const y = 1 + (v / max) * 5.4;
        const top = i >= raised.length - 3;
        s.scene.add(group([x, y, 0], [0, i * 0.7, 0], 0.5, rocket(top ? M.shell : M.satin, top ? M.cyan : M.cyanDim)));
        s.scene.add(group([x, y + 0.1, 0], [0, 0, 0], 1, plume(y + 1.6, 0.24)));
    });
    s.bloom = 0.5;
    return s;
}

