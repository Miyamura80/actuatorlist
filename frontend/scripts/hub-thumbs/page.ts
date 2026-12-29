import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import * as alts from "./alts";
import * as bom from "./bom";
import * as factory from "./factory";
import type { Shot } from "./lib";
import * as money from "./money";
import * as startups from "./startups";

// Browser side of render.ts: builds a scene by name and returns it as WebP.

const SHOTS: Record<string, (() => Shot) | (() => Shot)[]> = {
    "startups-launch": startups.launch,
    "startups-fleet": startups.fleet,
    "startups-station": startups.station,
    "startups-asteroid": startups.asteroid,
    "investors-coins": money.coins,
    "investors-vault": money.vault,
    "investors-notes": money.notes,
    "investors-sign": money.sign,
    "making-line": factory.line,
    "making-milling": factory.milling,
    "making-press": factory.press,
    "making-plant": factory.plant,
    "bom-exploded": bom.exploded,
    "bom-pedestals": bom.pedestals,
    "bom-layout": bom.layout,
    "bom-column": bom.column,
    "alts-lineup": alts.lineup,
    "alts-quad": alts.quad,
    "alts-around": alts.around,
    "alts-shaft": alts.stacked,
};

const W = 1280;
const H = 720;

// A dark studio: soft boxes overhead and at the sides for metal to reflect.
function studio(renderer: THREE.WebGLRenderer) {
    const env = new THREE.Scene();
    env.background = new THREE.Color("#050707");
    const panel = (w: number, h: number, pos: [number, number, number], power: number, color = "#ffffff") => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        m.position.set(...pos);
        m.lookAt(0, 0, 0);
        env.add(m);
    };
    panel(14, 5, [0, 11, 3], 7);
    panel(4, 12, [-12, 3, 5], 4.5);
    panel(3, 10, [12, 3, 3], 3, "#a5efec");
    panel(12, 7, [5, 4, 14], 1.5);
    panel(5, 9, [-8, 0, 12], 1.2);
    panel(12, 3, [0, 4, -13], 2.2, "#7de6e2");
    return new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture;
}

const canvas = document.createElement("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const environment = studio(renderer);

function draw(s: Shot, w: number, h: number) {
    renderer.setSize(w, h, false);
    s.scene.environment = environment;
    s.scene.environmentIntensity = 0.75;
    const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 8 });
    const composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(s.scene, s.camera));
    if (s.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), s.bloom * 0.5, 0.35, 1));
    composer.addPass(new OutputPass());
    composer.render();
    composer.dispose();
    target.dispose();
}

Object.assign(window, {
    shotNames: Object.keys(SHOTS),
    renderShot(name: string): string {
        const build = SHOTS[name]!;
        const out = document.createElement("canvas");
        out.width = W;
        out.height = H;
        const ctx = out.getContext("2d")!;
        if (Array.isArray(build)) {
            // Four tiles with a hairline between them.
            ctx.fillStyle = "#242424";
            ctx.fillRect(0, 0, W, H);
            build.forEach((b, i) => {
                draw(b(), W / 2, H / 2);
                const x = (i % 2) * (W / 2 + 2);
                const y = Math.floor(i / 2) * (H / 2 + 2);
                ctx.drawImage(canvas, 0, 0, W / 2, H / 2, x, y, W / 2 - 2, H / 2 - 2);
            });
        } else {
            draw(build(), W, H);
            ctx.drawImage(canvas, 0, 0);
        }
        return out.toDataURL("image/webp", 0.86);
    },
});
