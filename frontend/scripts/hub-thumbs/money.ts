import * as THREE from "three";
import { METALS } from "../../../src/supply-chain/metals";
import { type Shot, type V3, cyl, dollar, floor, mesh, seeded, shot, torus } from "./lib";

// Metal investors as a poker game: a hand of cards and chips.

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

function table(s: Shot) {
    floor(s, 0, 26);
    const top = mesh(new THREE.PlaneGeometry(300, 300), felt, [0, 0.004, 0], [-Math.PI / 2, 0, 0]);
    s.scene.add(top);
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

