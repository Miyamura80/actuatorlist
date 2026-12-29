import * as THREE from "three";
import { METAL_INVESTORS } from "../../../src/supply-chain/metals/investors";
import { METALS } from "../../../src/supply-chain/metals";
import { M, type Mat, type Shot, type V3, coin, cyl, dollar, floor, mesh, seeded, shot, torus } from "./lib";

// Metal investors as a poker game: chips, cards and a dealer button.

const felt = new THREE.MeshStandardMaterial({ color: "#041110", roughness: 1, metalness: 0, envMapIntensity: 0.3 });
const ivory = new THREE.MeshStandardMaterial({ color: "#a9b2b2", roughness: 0.45, metalness: 0, side: THREE.DoubleSide });
const clay = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide });
const CHIP = { cyan: clay("#2fa09b"), black: clay("#15191a"), grey: clay("#566163"), white: clay("#a9b2b2") };
type ChipColor = keyof typeof CHIP;

// A casino chip: six edge spots wrapping onto the faces, and a $ inlay.
function chip(color: ChipColor) {
    const g = new THREE.Group();
    const body = CHIP[color];
    const spot = color === "white" ? CHIP.cyan : CHIP.white;
    g.add(cyl(1, 1, 0.2, body));
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(mesh(new THREE.CylinderGeometry(1.004, 1.004, 0.2, 12, 1, true, a, 0.42), spot));
        for (const s of [1, -1]) {
            const r = new THREE.RingGeometry(0.76, 1.004, 12, 1, a - Math.PI / 2, 0.42);
            r.rotateX((-s * Math.PI) / 2);
            g.add(mesh(r, spot, [0, s * 0.1015, 0]));
        }
    }
    for (const s of [1, -1]) {
        g.add(cyl(0.6, 0.6, 0.004, spot, [0, s * 0.102, 0]), torus(0.68, 0.012, spot, [0, s * 0.1, 0], [Math.PI / 2, 0, 0]));
        const d = dollar(0.72, 0.02, color === "white" ? CHIP.white : CHIP.black);
        d.rotation.x = (-s * Math.PI) / 2;
        d.position.y = s * 0.108;
        g.add(d);
    }
    return g;
}

function chipStack(n: number, pos: V3, color: ChipColor, seed: number) {
    const rnd = seeded(seed);
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
        const c = chip(color);
        c.position.set((rnd() - 0.5) * 0.09, 0.1 + i * 0.203, (rnd() - 0.5) * 0.09);
        c.rotation.y = rnd() * 6;
        g.add(c);
    }
    g.position.set(...pos);
    return g;
}

function roundRect(w: number, h: number, r: number) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0);
    s.lineTo(w / 2, h / 2 - r);
    s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-w / 2, -h / 2 + r);
    s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
    return s;
}

type Suit = "\u2660" | "\u2666" | "\u2663" | "\u2665";
const CW = 2.5;
const CH = 3.5;

function faceTexture(rank: string, suit: Suit, name?: string) {
    const c = document.createElement("canvas");
    c.width = 500;
    c.height = 700;
    const x = c.getContext("2d")!;
    x.fillStyle = "#eef3f3";
    x.fillRect(0, 0, 500, 700);
    x.fillStyle = suit === "\u2666" || suit === "\u2665" ? "#1f8f8a" : "#0b0f10";
    x.textAlign = "center";
    x.textBaseline = "middle";
    const corner = () => {
        x.font = `700 ${rank.length > 1 ? 82 : 104}px sans-serif`;
        x.fillText(rank, 74, 78);
        x.font = "84px 'DejaVu Sans', sans-serif";
        x.fillText(`${suit}\uFE0E`, 74, 166);
    };
    corner();
    x.save();
    x.translate(500, 700);
    x.rotate(Math.PI);
    corner();
    x.restore();
    if (name) {
        x.font = "700 210px sans-serif";
        x.fillText(rank, 250, 340);
        x.font = "500 40px sans-serif";
        x.fillText(name, 250, 480);
    } else {
        x.font = "330px 'DejaVu Sans', sans-serif";
        x.fillText(`${suit}\uFE0E`, 250, 360);
    }
    return c;
}

function backTexture() {
    const c = document.createElement("canvas");
    c.width = 500;
    c.height = 700;
    const x = c.getContext("2d")!;
    x.fillStyle = "#eef3f3";
    x.fillRect(0, 0, 500, 700);
    x.fillStyle = "#0e3f3d";
    x.fillRect(30, 30, 440, 640);
    x.strokeStyle = "#7de6e2";
    x.lineWidth = 5;
    x.beginPath();
    x.rect(30, 30, 440, 640);
    x.clip();
    for (let i = -700; i < 1200; i += 44) {
        x.moveTo(i, 0);
        x.lineTo(i + 700, 700);
        x.moveTo(i + 700, 0);
        x.lineTo(i, 700);
    }
    x.stroke();
    return c;
}

// A card lying in the XY plane, face towards +Z.
function card(rank: string, suit: Suit, name?: string) {
    const print = (c: HTMLCanvasElement) => {
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 16;
        const g = new THREE.ShapeGeometry(roundRect(CW, CH, 0.17), 10);
        const p = g.getAttribute("position");
        const uv = g.getAttribute("uv");
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CW + 0.5, p.getY(i) / CH + 0.5);
        return mesh(g, new THREE.MeshStandardMaterial({ map, color: "#b4bcbc", roughness: 0.55, metalness: 0 }));
    };
    const g = new THREE.Group();
    const front = print(faceTexture(rank, suit, name));
    front.position.z = 0.017;
    const back = print(backTexture());
    back.rotation.y = Math.PI;
    back.position.z = -0.017;
    g.add(mesh(new THREE.ExtrudeGeometry(roundRect(CW, CH, 0.17), { depth: 0.028, bevelEnabled: false, curveSegments: 10 }), ivory, [0, 0, -0.014]), front, back);
    return g;
}

const lay = (c: THREE.Group, pos: V3, turn: number, up = true, k = 1) => {
    const g = new THREE.Group();
    c.rotation.x = up ? -Math.PI / 2 : Math.PI / 2;
    g.add(c);
    g.position.set(...pos);
    g.rotation.y = turn;
    g.scale.setScalar(k);
    return g;
};

function table(s: Shot) {
    floor(s, 0, 26);
    const top = mesh(new THREE.PlaneGeometry(300, 300), felt, [0, 0.004, 0], [-Math.PI / 2, 0, 0]);
    s.scene.add(top);
}

// Deals per year, oldest first.
function dealsPerYear() {
    const m = new Map<number, number>();
    for (const inv of METAL_INVESTORS) for (const d of inv.deals) m.set(d.year, (m.get(d.year) ?? 0) + 1);
    return [...m].sort((a, b) => a[0] - b[0]).map(([, n]) => n);
}

// One chip per deal, one stack per year, with a pair of aces in front.
export function chips(): Shot {
    const s = shot([2.6, 5.2, 15.5], [0.1, 1.3, 0.4], 28);
    table(s);
    const years = dealsPerYear();
    const colors: ChipColor[] = ["grey", "white", "black", "grey", "cyan"];
    years.forEach((n, i) => s.scene.add(chipStack(n, [(i - (years.length - 1) / 2) * 2.4, 0, -0.6], i === years.length - 1 ? "cyan" : colors[i % 4]!, 13 + i * 5)));
    s.scene.add(lay(card("A", "\u2660"), [-2.9, 0.03, 2.7], 0.22, true, 0.8), lay(card("A", "\u2666"), [-1.4, 0.06, 2.8], -0.12, true, 0.8));
    const lean = chip("cyan");
    lean.position.set(2.1, 0.97, 1.35);
    lean.rotation.set(1.3, 0.2, 0.3);
    s.scene.add(lean);
    return s;
}

// A hand of the magnet metals, fanned over a bank of chips.
export function hand(): Shot {
    const s = shot([0, 4, 17], [0, 2.5, 0], 30);
    table(s);
    const suits: Suit[] = ["\u2660", "\u2666", "\u2663", "\u2665", "\u2660"];
    METALS.slice(0, 5).forEach((m, i) => {
        const a = (2 - i) * 0.235;
        const c = card(m.symbol, suits[i]!, m.name);
        const R = 9.2;
        c.position.set(-Math.sin(a) * R, Math.cos(a) * R - 6.1, i * 0.05);
        c.rotation.z = a;
        s.scene.add(c);
    });
    s.scene.add(chipStack(5, [-6, 0, 2.2], "cyan", 3), chipStack(3, [-4.3, 0, 3.3], "black", 5), chipStack(6, [6, 0, 2.2], "grey", 7), chipStack(4, [4.3, 0, 3.3], "cyan", 9));
    return s;
}

// All in: one chip in the pot for every investor on file.
export function pot(): Shot {
    const s = shot([0, 7.2, 13.5], [0, 0.75, 0.2], 30);
    table(s);
    const rnd = seeded(77);
    const colors: ChipColor[] = ["cyan", "black", "grey", "white", "cyan"];
    METAL_INVESTORS.forEach((_, i) => {
        // Settle outwards from a mound: inner chips sit higher.
        const k = i / METAL_INVESTORS.length;
        const d = 0.3 + Math.sqrt(k) * 3.9;
        const a = i * 2.399;
        const c = chip(colors[i % 5]!);
        const h = Math.max(0, 1.5 * (1 - d / 3.6));
        c.position.set(Math.cos(a) * d * 1.3, 0.13 + h + (h > 0 ? 0.12 : 0), Math.sin(a) * d * 0.72);
        const tilt = h > 0 ? 0.42 : 0;
        c.rotation.set(Math.sin(a) * tilt, rnd() * 6, -Math.cos(a) * tilt);
        s.scene.add(c);
    });
    s.scene.add(lay(card("A", "\u2660"), [-5.7, 0.03, 1.9], 0.35, true, 0.75), lay(card("K", "\u2660"), [-4.6, 0.06, 2.9], 0.1, true, 0.75));
    s.scene.add(lay(card("Q", "\u2666"), [4.6, 0.03, -2.9], 0.2, false, 0.75), lay(card("Q", "\u2665"), [5.7, 0.06, -2.5], -0.1, false, 0.75));
    return s;
}

// The table: a royal flush on the board, stacks at every seat.
export function board(): Shot {
    const s = shot([0, 10.5, 13.5], [0, 0, 0.35], 31);
    floor(s, -0.6, 34);
    const oval = (r: number, h: number, y: number, mat: Mat) => {
        const m = cyl(r, r, h, mat, [0, y, 0], undefined, 128);
        m.scale.z = 0.56;
        return m;
    };
    s.scene.add(oval(8.4, 0.5, -0.27, M.black), oval(7.75, 0.5, -0.245, felt));
    for (const [r, t, m] of [[8.08, 0.3, M.dark], [7.74, 0.03, M.glow], [6.1, 0.018, M.cyanDim]] as const) {
        const ring = torus(r, t, m, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
        ring.scale.y = 0.56;
        s.scene.add(ring);
    }
    ["10", "J", "Q", "K", "A"].forEach((r, i) => s.scene.add(lay(card(r, "\u2660"), [(i - 2) * 1.72, 0.03, -0.35], 0, true, 0.62)));
    const seats: [number, number, ChipColor, number][] = [[-5.6, -0.9, "grey", 6], [5.6, -0.9, "black", 8], [-4.6, 1.75, "cyan", 9], [4.6, 1.75, "cyan", 5], [-1.9, -2.9, "white", 4], [2, -2.9, "grey", 7]];
    seats.forEach(([x, z, c, n], i) => {
        const a = chipStack(n, [x, 0, z], c, 21 + i);
        a.scale.setScalar(0.48);
        const b = chipStack(Math.ceil(n / 2), [x + 1.05, 0, z + 0.1], c === "cyan" ? "black" : "cyan", 41 + i);
        b.scale.setScalar(0.48);
        s.scene.add(a, b);
    });
    const button = coin(M.steel, M.black);
    button.scale.setScalar(0.5);
    button.position.set(0, 0.06, 2.1);
    s.scene.add(button);
    return s;
}
