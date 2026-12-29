import { describe, expect, test } from "bun:test";
import { type BufferGeometry, Euler, Matrix4, ShaderLib, Vector3 } from "three";
import { ALT_SCENES } from "../../src/supply-chain/alts";
import { BOM_CASES } from "../../src/supply-chain/bom";
import { caseScene } from "../../src/supply-chain/bom/scene";
import { sceneProblems } from "../../src/supply-chain/scenes/check";
import { DEMO_SCENES } from "../../src/supply-chain/scenes/demos";
import { MAGNET_LOOPS } from "../../src/supply-chain/scenes/magnet-loops";
import { PRECISION_LOOPS } from "../../src/supply-chain/scenes/precision-loops";
import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../src/supply-chain/scenes/site-art";
import type { PartShape } from "../../src/supply-chain/scenes/spec";
import { explodePoints, loopPoints } from "../src/three/looks/bounds";
import { CYAN, FINISHES, accented, finish, finishFor } from "../src/three/looks/palette";
import { floorMaterial, spread, sampleCount } from "../src/three/looks/Exposure";
import { refinedPart } from "../src/three/looks/refine";
import { fitPoints } from "../src/three/looks/Rig";
import { glassSkin, litSkin } from "../src/three/looks/skins";
import { swap } from "../src/three/looks/surface";

const explodes = [...DEMO_SCENES, HERO_ACTUATOR, PRODUCT_CONCEPT, ...BOM_CASES.map(caseScene)];
const loops = [...MAGNET_LOOPS, ...PRECISION_LOOPS];
const shapes: (PartShape & { label: string })[] = [
    ...explodes.flatMap((s) => s.parts),
    ...loops.flatMap((l) => l.actors),
    ...ALT_SCENES.flatMap((s) => (s.kind === "loop" ? s.spec.actors : s.spec.parts)),
];

function volume(g: BufferGeometry): number {
    const p = g.getAttribute("position");
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    let v = 0;
    for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i);
        v += a.dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2)));
    }
    return v;
}

describe("3D looks", () => {
    test("exposures cover the soft box and the pixel evenly", () => {
        for (const base of [2, 3, 5, 7]) {
            const at = Array.from({ length: 48 }, (_, i) => spread(i + 1, base));
            expect(Math.min(...at)).toBeGreaterThanOrEqual(0);
            expect(Math.max(...at)).toBeLessThan(1);
            expect(at.reduce((a, b) => a + b, 0) / at.length).toBeCloseTo(0.5, 1);
        }
    });

    test("the hero and product scenes are sound", () => {
        expect([HERO_ACTUATOR, PRODUCT_CONCEPT].flatMap(sceneProblems)).toEqual([]);
    });

    test("every piece has a finish and faces outwards", () => {
        for (const shape of shapes) {
            refinedPart(shape).forEach((p, i) => {
                expect(finish(finishFor(shape, p.tone, i))).toBeDefined();
                // Wire tubes are open-ended.
                if (shape.component !== "coil") expect(volume(p.geometry)).toBeGreaterThan(0);
            });
        }
    });

    // The materials patch three.js's own shaders by name; a renamed anchor
    // must fail here, not cost the parts their shadows and grain unnoticed.
    test("every shader patch still finds its place in three.js", () => {
        const floor = floorMaterial({ value: null }, { value: new Matrix4() }, 0.3);
        const materials = [litSkin(FINISHES.steel, 10).face, litSkin(FINISHES.lamination, 10).face, glassSkin(10).face, floor];
        for (const m of materials) {
            const { vertexShader, fragmentShader } = ShaderLib.standard;
            const shader = { uniforms: {}, vertexShader, fragmentShader };
            m.onBeforeCompile(shader as never, null as never);
            expect(shader.vertexShader).not.toBe(vertexShader);
            expect(shader.fragmentShader).not.toBe(fragmentShader);
        }
        expect(() => swap("void main() {}", "#include <renamed>", "")).toThrow("renamed");
    });

    test("the looks keep to black, grey and cyan", () => {
        const tint = (hex: string) => {
            const c = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
            return Math.max(...c) - Math.min(...c);
        };
        for (const f of Object.values(FINISHES))
            if (f.color !== CYAN) expect(tint(f.color)).toBeLessThan(16);
        expect(accented(FINISHES.steel).color).toBe(CYAN);
        // North and south poles stay apart on a cyan magnet ring.
        expect(accented(FINISHES.magnetS).color).not.toBe(accented(FINISHES.magnetN).color);
    });

    test("a part is made of what its kind usually is, unless it says", () => {
        const rod: PartShape = { component: "cylinder", props: { radius: 2, length: 9 } };
        expect(finishFor(rod, undefined, 0)).toBe("steel");
        expect(finishFor({ ...rod, material: "rubber" }, undefined, 0)).toBe("rubber");
        // Screws stay screws whatever the part around them is made of.
        expect(finishFor({ ...rod, material: "alu" }, "alt", 1)).toBe("bolt");
        const lamp = PRECISION_LOOPS.flatMap((l) => l.actors).find((a) => a.label === "UV lamp");
        expect(lamp?.material).toBe("light");
    });

    test("every scene fits its frame", () => {
        const tan = Math.tan((26 * Math.PI) / 360);
        const turn = new Euler(0, Math.PI / 2, 0);
        const outlines = [...explodes.map((s) => explodePoints(s.parts, 1, s.stagger ?? 0, turn)), ...loops.map(loopPoints)];
        const back = new Vector3(0.62, 0.36, 0.78).normalize();
        const right = new Vector3(0, 1, 0).cross(back).normalize();
        const up = back.clone().cross(right).normalize();
        for (const points of outlines) {
            const fit = fitPoints(points, back, tan, 960, 540, 1);
            for (const p of points) {
                const v = p.clone().add(fit.offset);
                const half = tan * (fit.distance - v.dot(back));
                expect(Math.abs(v.dot(up))).toBeLessThanOrEqual(half * 1.001);
                expect(Math.abs(v.dot(right))).toBeLessThanOrEqual(half * (960 / 540) * 1.001);
            }
        }
    });
});

test("the preview asks only for the samples a float target can take", () => {
    const device = (offered: number[] | null) => ({ getInternalformatParameter: () => offered && Int32Array.from(offered) }) as unknown as WebGL2RenderingContext;
    expect(sampleCount(device([8, 4, 2]))).toBe(4);
    expect(sampleCount(device([2]))).toBe(2);
    expect(sampleCount(device([]))).toBe(0);
    expect(sampleCount(device(null))).toBe(0);
});
