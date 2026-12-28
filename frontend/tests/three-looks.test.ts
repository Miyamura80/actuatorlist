import { describe, expect, test } from "bun:test";
import { type BufferGeometry, Euler, Vector3 } from "three";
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
import { finish, finishFor } from "../src/three/looks/palette";
import { refinedPart } from "../src/three/looks/refine";
import { fitPoints } from "../src/three/looks/Rig";
import { LOOKS } from "../src/three/looks/types";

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
    test("the hero and product scenes are sound", () => {
        expect([HERO_ACTUATOR, PRODUCT_CONCEPT].flatMap(sceneProblems)).toEqual([]);
    });

    test("every piece has a finish and faces outwards, plain and detailed", () => {
        for (const shape of shapes) {
            for (const detailed of [false, true]) {
                refinedPart(shape, detailed).forEach((p, i) => {
                    if (p.tone === "lines") return;
                    expect(finish(finishFor(shape, shape.label, p.tone, i))).toBeDefined();
                    // Wire tubes are open-ended and never cut open.
                    if (shape.component !== "coil") expect(volume(p.geometry)).toBeGreaterThan(0);
                });
            }
        }
    });

    test("chamfers stay inside the plain part", () => {
        const reach = (shape: PartShape, detailed: boolean) =>
            Math.max(
                ...refinedPart(shape, detailed)
                    .filter((p) => p.tone !== "lines")
                    .map((p) => {
                        p.geometry.computeBoundingBox();
                        return p.geometry.boundingBox?.max.z ?? 0;
                    }),
            );
        for (const shape of HERO_ACTUATOR.parts) expect(reach(shape, true)).toBeCloseTo(reach(shape, false), 3);
    });

    test("materials follow what a part is, not only its shape", () => {
        const id = (label: string, shape: PartShape) => finishFor(shape, label, undefined, 0);
        const rod: PartShape = { component: "cylinder", props: { radius: 2, length: 9 } };
        expect(id("Shaft", rod)).toBe("steel");
        expect(id("Rubber bladder (Air inside)", rod)).toBe("rubber");
        expect(id("Laser beam", rod)).toBe("light");
        expect(id("Field coil", { component: "ring", props: { outer: 9, inner: 5, length: 4 } })).toBe("copper");
    });

    test("every scene fits its frame in every look", () => {
        const tan = Math.tan((26 * Math.PI) / 360);
        const turn = new Euler(0, Math.PI / 2, 0);
        const outlines = [...explodes.map((s) => explodePoints(s.parts, 1, s.stagger ?? 0, turn)), ...loops.map(loopPoints)];
        for (const look of Object.values(LOOKS)) {
            const back = new Vector3(...look.explodeDir).normalize();
            const right = new Vector3(0, 1, 0).cross(back).normalize();
            const up = back.clone().cross(right).normalize();
            for (const points of outlines) {
                const fit = fitPoints(points, back, tan, 960, 540, 1, look.ortho);
                for (const p of points) {
                    const v = p.clone().add(fit.offset);
                    const half = look.ortho ? 270 / fit.scale : tan * (fit.distance - v.dot(back));
                    expect(Math.abs(v.dot(up))).toBeLessThanOrEqual(half * 1.001);
                    expect(Math.abs(v.dot(right))).toBeLessThanOrEqual(half * (960 / 540) * 1.001);
                }
            }
        }
    });
});
