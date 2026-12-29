import * as THREE from "three";
import { METAL_STARTUPS, startupRaised } from "../../../src/supply-chain/metals/startups";
import { M, type Mat, type Shot, type V3, ball, box, cyl, floor, group, lathe, mesh, part, rod, seeded, shot, stars, torus } from "./lib";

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

function smoke(s: Shot, y: number, spread: number, n: number, seed: number) {
    const rnd = seeded(seed);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    // A billow: overlapping soft discs.
    for (let i = 0; i < 26; i++) {
        const a = rnd() * 7;
        const d = rnd() * 62;
        const px = 128 + Math.cos(a) * d;
        const py = 128 + Math.sin(a) * d;
        const r = 24 + rnd() * 36;
        const g = x.createRadialGradient(px, py - r * 0.2, 0, px, py, r);
        g.addColorStop(0, "rgba(255,255,255,.4)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 256, 256);
    }
    const soft = new THREE.CanvasTexture(c);
    for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.pow(rnd(), 0.6) * spread;
        const near = 1 - d / spread;
        const size = 1.4 + rnd() * 1.8;
        const puff = new THREE.Sprite(new THREE.SpriteMaterial({
            map: soft, color: new THREE.Color("#55696b").lerp(new THREE.Color("#c3fffd"), near * near * 0.8),
            transparent: true, opacity: 0.2 + rnd() * 0.2, depthWrite: false, fog: false, rotation: rnd() * 6,
        }));
        puff.scale.setScalar(size);
        puff.position.set(Math.cos(a) * d, y + size * 0.22 + rnd() * near * 0.7, Math.sin(a) * d * 0.6);
        s.scene.add(puff);
    }
}

// The planet's limb with a thin lit atmosphere.
function planet(s: Shot, r: number, pos: V3) {
    s.scene.add(mesh(new THREE.SphereGeometry(r, 128, 96), new THREE.MeshStandardMaterial({ color: "#0d2221", roughness: 0.9, metalness: 0 }), pos));
    const glow = new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide,
        vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }",
        fragmentShader: "varying vec3 n; varying vec3 v; void main(){ float k = pow(clamp(-dot(n,v)*2.6,0.,1.), 2.2); gl_FragColor = vec4(vec3(.35,.9,.88)*k, k); }",
    });
    s.scene.add(mesh(new THREE.SphereGeometry(r * 1.045, 128, 96), glow, pos));
}

export function launch(): Shot {
    const s = shot([7, 1.6, 15], [0, 4.1, 0], 34);
    stars(s, 260, 7);
    floor(s, 0, 24);
    const r = rocket();
    r.position.y = 2.6;
    r.rotation.z = -0.05;
    s.scene.add(r);
    s.scene.add(group([0, 2.75, 0], [0, 0, -0.05], 1, plume(2.9, 0.5)));
    const light = new THREE.PointLight("#7de6e2", 26, 14);
    light.position.set(0, 1.5, 0.6);
    s.scene.add(light);
    smoke(s, 0, 5.6, 260, 11);
    // Gantry.
    for (const [x, z] of [[-2.6, -0.6], [-1.8, -0.6], [-2.6, -1.4], [-1.8, -1.4]] as const) s.scene.add(rod([x, 0, z], [x, 8, z], 0.05, M.satin));
    for (let y = 0; y < 8; y++) {
        s.scene.add(rod([-2.6, y, -0.6], [-1.8, y + 1, -0.6], 0.03, M.satin), rod([-1.8, y, -1.4], [-1.8, y + 1, -0.6], 0.03, M.satin), rod([-2.6, y, -0.6], [-1.8, y, -0.6], 0.035, M.satin));
    }
    s.bloom = 0.55;
    return s;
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

// An orbital refinery: a station whose ring is a magnet rotor.
export function station(): Shot {
    const s = shot([8, 5, 14], [0.4, -0.2, 0], 36);
    stars(s, 320, 3);
    planet(s, 30, [-10, -33, -16]);
    const g = new THREE.Group();
    const ring = part({ component: "magnet-ring", props: { poles: 24, outer: 42, inner: 35, length: 9, backIron: 3, backIronSide: "outer" } }, M.cyanDim, M.satin);
    ring.scale.setScalar(0.1);
    g.add(ring);
    g.add(torus(4.25, 0.1, M.satin), torus(4.25, 0.03, M.glow, [0, 0, 0.12]));
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(rod([Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0], [Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0], 0.09, M.satin));
    }
    const X: V3 = [Math.PI / 2, 0, 0];
    g.add(cyl(0.75, 0.75, 4.6, M.shell, [0, 0, 0], X), cyl(0.8, 0.8, 0.35, M.black, [0, 0, 1.2], X), cyl(0.78, 0.78, 0.1, M.glow, [0, 0, 1.55], X), cyl(0.3, 0.75, 0.7, M.satin, [0, 0, 2.65], X), cyl(1, 1, 0.5, M.dark, [0, 0, -2.2], X));
    for (const side of [-1, 1]) {
        g.add(rod([0, 0, -2.2], [side * 5.8, 0, -2.2], 0.06, M.satin));
        for (let i = 0; i < 3; i++) g.add(box(1.25, 2.5, 0.05, M.cyanDim, [side * (2 + i * 1.4), 0, -2.2], undefined, 0.01), box(0.03, 2.5, 0.07, M.shell, [side * (2 + i * 1.4), 0, -2.2], undefined, 0.01));
    }
    g.rotation.set(-0.35, 0.55, 0.12);
    s.scene.add(g);
    const r = rocket();
    r.scale.setScalar(0.32);
    r.position.set(5.2, -2.7, 1);
    r.rotation.set(0.2, 0, 0.9);
    s.scene.add(r);
    s.bloom = 0.2;
    return s;
}

// A lander drilling an asteroid for metal.
export function asteroid(): Shot {
    const s = shot([5, 3.6, 13], [0.3, 1.3, 0], 34);
    stars(s, 320, 5);
    const rnd = seeded(9);
    const geo = new THREE.SphereGeometry(9, 420, 300);
    const pos = geo.getAttribute("position");
    const craters = Array.from({ length: 46 }, () => ({ d: new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.3).normalize(), r: 0.07 + rnd() * 0.17 }));
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).normalize();
        let h = 9 + 0.16 * Math.sin(v.x * 9 + v.z * 5) * Math.cos(v.z * 11 + v.y * 6) + 0.05 * Math.sin(v.x * 37) * Math.sin(v.z * 41 + v.y * 29);
        for (const c of craters) {
            const k = v.angleTo(c.d) / c.r;
            if (k < 1.35) h += k < 1 ? -0.42 * (1 - k * k) * c.r * 9 * 0.6 + 0.1 : 0.1 * (1 - (k - 1) / 0.35);
        }
        if (v.angleTo(new THREE.Vector3(0, 1, 0)) < 0.2) h = Math.min(h, 9.02);
        pos.setXYZ(i, v.x * h, v.y * h, v.z * h);
    }
    geo.computeVertexNormals();
    s.scene.add(mesh(geo, new THREE.MeshStandardMaterial({ color: "#3b4546", roughness: 0.95, metalness: 0.1 }), [0, -9, 0]));
    const g = new THREE.Group();
    g.add(cyl(1.15, 1.35, 0.7, M.shell, [0, 1.75, 0], undefined, 8), cyl(0.7, 1.1, 0.75, M.shell, [0, 2.45, 0], undefined, 8), cyl(1.37, 1.37, 0.12, M.cyan, [0, 1.42, 0], undefined, 8), ball(0.5, M.black, [0, 2.8, 0]), torus(0.5, 0.05, M.glow, [0, 2.86, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const f: V3 = [Math.cos(a) * 2.35, 0.08, Math.sin(a) * 2.35];
        g.add(rod([Math.cos(a) * 1.15, 1.8, Math.sin(a) * 1.15], f, 0.08, M.steel), rod([Math.cos(a) * 1.1, 1.25, Math.sin(a) * 1.1], f, 0.05, M.satin), cyl(0.3, 0.36, 0.1, M.satin, f));
    }
    const screw = part({ component: "roller-screw", props: { screwDiameter: 8, length: 30, lead: 6, rollers: 6, rollerDiameter: 3, rollerLength: 10, piece: "screw" } }, M.steel);
    screw.scale.setScalar(0.055);
    screw.rotation.x = Math.PI / 2;
    screw.position.y = 0.7;
    g.add(screw, rod([0, 3.2, 0], [0.5, 4.4, 0], 0.03, M.satin), lathe([[0, 0], [0.3, 0.06], [0.55, 0.22]], M.shell, [0.5, 4.3, 0], [0.5, 0, -0.6]));
    s.scene.add(g);
    const hot = new THREE.PointLight("#7de6e2", 7, 6);
    hot.position.set(0, 0.35, 0.5);
    s.scene.add(hot);
    for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2;
        const d = 0.5 + rnd() * 1.7;
        const c = mesh(new THREE.DodecahedronGeometry(0.06 + rnd() * 0.16), rnd() > 0.45 ? M.cyan : M.glowSoft, [Math.cos(a) * d, 0.1 + (rnd() > 0.7 ? rnd() * 0.9 : 0), Math.sin(a) * d], [rnd() * 3, rnd() * 3, 0]);
        s.scene.add(c);
    }
    s.bloom = 0.35;
    return s;
}
