// three.js objects and frame refs are mutated every frame by design (R3F).
/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useContext, useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, type Group, type InstancedMesh, type Material, Matrix4, type Object3D, Vector3 } from "three";
import { partExtent } from "../../../../src/supply-chain/scenes/motion";
import type { PartShape } from "../../../../src/supply-chain/scenes/spec";
import { planetaryPose } from "../parts";
import { edgeLines } from "../parts/geometry";
import type { PartLook } from "../scene/look";
import { type FinishId, accented, finish, finishFor, isSectioned, spinOf } from "./palette";
import { outlineHull, refinedPart } from "./refine";
import { type Skin, aimPlanes, createSkin, newWedge } from "./skins";
import { type Look, RunContext } from "./types";

interface Props {
    shape: PartShape;
    label: string;
    accent?: boolean;
    // Authored see-through: glass where the look has it.
    ghost?: boolean;
    state?: PartLook;
    look: Look;
    // Loops drive glow and fades through this every frame.
    applyRef?: RefObject<((look: PartLook) => void) | null>;
}

function Copies({ geometry, matrices, material, shadow }: {
    geometry: BufferGeometry;
    matrices?: Matrix4[];
    material: Material;
    shadow?: boolean;
}) {
    const ref = useRef<InstancedMesh>(null);
    useLayoutEffect(() => {
        const mesh = ref.current;
        if (!mesh || !matrices) return;
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
    }, [matrices]);
    if (!matrices) return <mesh geometry={geometry} material={material} castShadow={shadow} receiveShadow={shadow} />;
    return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={shadow} receiveShadow={shadow} />;
}

const axis = new Vector3();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

export function StyledPart({ shape, label, accent, ghost, state, look, applyRef }: Props) {
    const key = JSON.stringify([shape.component, shape.props]);
    // Keyed on the serialised shape: callers may pass a fresh object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const pieces = useMemo(() => refinedPart(shape, look.detailed), [key, look]);
    const size = useThree((s) => s.size);
    const group = useRef<Group>(null);
    const turn = useRef<Group>(null);
    const run = useContext(RunContext);
    const cutOpen = look.id === "section" && isSectioned(shape, label);
    const wedge = useMemo(newWedge, []);
    const r = partExtent(shape).r;

    const skins = useMemo(() => {
        const made = new Map<FinishId, Skin>();
        return pieces.map((p, i) => {
            if (p.tone === "lines") return null;
            const id = finishFor(shape, label, p.tone, i);
            const hit = made.get(id);
            if (hit) return hit;
            const f = accent ? accented(finish(id)) : finish(id);
            const skin = createSkin(look.id, {
                finish: f,
                wedge: cutOpen ? wedge : undefined,
                solid: accent && !ghost && shape.component !== "housing" && !/sleeve/i.test(label),
                hatch: Math.max(1.1, r * 0.055),
                ghost,
                accent,
            });
            made.set(id, skin);
            return skin;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pieces, label, accent, ghost, look, cutOpen, wedge]);
    const hulls = useMemo(
        () => pieces.map((p, i) => (skins[i]?.ink && p.tone !== "lines" ? outlineHull(p.geometry) : null)),
        [pieces, skins],
    );
    const edges = useMemo(() => pieces.map((p, i) => (skins[i]?.edge ? edgeLines(p) : null)), [pieces, skins]);
    const apply = useMemo(() => {
        const unique = [...new Set(skins.filter((s): s is Skin => s !== null))];
        return (l: PartLook) => {
            for (const s of unique) s.apply(l);
        };
    }, [skins]);

    useLayoutEffect(() => {
        apply(state ?? {});
        if (applyRef) applyRef.current = apply;
    }, [apply, state, applyRef]);
    useLayoutEffect(() => {
        for (const s of skins) (s?.ink?.uniforms.view.value as Vector3 | undefined)?.set(size.width, size.height, 1.5);
    }, [skins, size]);
    useLayoutEffect(
        () => () => {
            for (const g of [...hulls, ...edges]) g?.dispose();
        },
        [hulls, edges],
    );
    useLayoutEffect(
        () => () => {
            for (const s of skins) s?.dispose();
        },
        [skins],
    );

    // The removed quarter always opens towards the camera's side (+x, +y, +z)
    // whichever way the part's axis points.
    useFrame(() => {
        const g = group.current;
        if (turn.current) turn.current.rotation.z = run.current * spinOf(shape);
        if (!cutOpen || !g) return;
        g.updateWorldMatrix(true, false);
        wedge.apex.setFromMatrixPosition(g.matrixWorld);
        axis.setFromMatrixColumn(g.matrixWorld, 2);
        const [ax, ay, az] = [Math.abs(axis.x), Math.abs(axis.y), Math.abs(axis.z)];
        wedge.a.copy(ax >= ay && ax >= az ? Y : X);
        wedge.b.copy(az > ax && az > ay ? Y : Z);
        for (const s of skins) if (s) aimPlanes(s, wedge);
    });

    const planets = shape.component === "planetary-stage" ? shape.props : null;
    useFrame(() => {
        const g = turn.current;
        if (!planets || !look.runs || !g) return;
        const orbit = ((planets.sunTeeth + planets.planetTeeth) * planets.module) / 2;
        const start = planetaryPose(planets, planets.phase ?? 0);
        const pose = planetaryPose(planets, (planets.phase ?? 0) + run.current);
        const [, sun, copies, plate] = g.children as Object3D[];
        if (sun) sun.rotation.z = pose.sun - start.sun;
        if (plate) plate.rotation.z = pose.carrier - start.carrier;
        const mesh = copies?.children[0] as InstancedMesh | undefined;
        if (!mesh) return;
        pose.planets.forEach(({ theta, spin }, i) => {
            mesh.setMatrixAt(
                i,
                new Matrix4().makeTranslation(orbit * Math.cos(theta), orbit * Math.sin(theta), 0).multiply(new Matrix4().makeRotationZ(spin)),
            );
        });
        mesh.instanceMatrix.needsUpdate = true;
    });

    return (
        <group ref={group}>
            <group ref={turn}>
                {pieces.map((p, i) => {
                    const k = `${i}`;
                    const skin = skins[i];
                    if (!skin) return null;
                    const hull = hulls[i];
                    const edge = edges[i];
                    return (
                        <group key={k}>
                            <Copies geometry={p.geometry} matrices={p.matrices} material={skin.face} shadow={look.id !== "iso" && look.id !== "xray"} />
                            {skin.cut && <Copies geometry={p.geometry} matrices={p.matrices} material={skin.cut} />}
                            {hull && skin.ink && <Copies geometry={hull} matrices={p.matrices} material={skin.ink} />}
                            {edge && skin.edge && <lineSegments geometry={edge} material={skin.edge} raycast={() => null} />}
                        </group>
                    );
                })}
            </group>
        </group>
    );
}
