import { type RefObject, useLayoutEffect, useMemo, useRef } from "react";
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from "three";
import { partExtent } from "../../../../src/supply-chain/scenes/motion";
import type { PartMaterial, PartShape } from "../../../../src/supply-chain/scenes/spec";
import { accented, finish, finishFor } from "./palette";
import { refinedPart } from "./refine";
import { type PartLook, type Skin, glassSkin, litSkin } from "./skins";

interface Props {
    shape: PartShape & { material?: PartMaterial };
    accent?: boolean;
    // Authored see-through: drawn as glass.
    ghost?: boolean;
    state?: PartLook;
    // Loops drive glow and fades through this every frame.
    applyRef?: RefObject<((look: PartLook) => void) | null>;
}

function Copies({ geometry, matrices, material, shadow }: {
    geometry: BufferGeometry;
    matrices?: Matrix4[];
    material: Material;
    shadow: boolean;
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

export function StyledPart({ shape, accent, ghost, state, applyRef }: Props) {
    const key = JSON.stringify([shape.component, shape.props, shape.material]);
    // Keyed on the serialised shape: callers may pass a fresh object each render.
    const pieces = useMemo(
        () => refinedPart(shape).map((p, i) => ({ ...p, made: finishFor(shape, p.tone, i) })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key],
    );
    // One skin per material, shared by the pieces made of it.
    const skins = useMemo(() => {
        const size = partExtent(shape).r;
        const skinOf = (id: PartMaterial): Skin => {
            if (ghost) return glassSkin(size);
            // Screws stay black in a cyan part.
            const tinted = accent && (id !== "bolt" || shape.component === "bolt");
            return litSkin(tinted ? accented(finish(id)) : finish(id), size);
        };
        return new Map([...new Set(pieces.map((p) => p.made))].map((id) => [id, skinOf(id)]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pieces, accent, ghost]);

    useLayoutEffect(() => {
        const apply = (l: PartLook) => {
            for (const s of skins.values()) s.apply(l);
        };
        apply(state ?? {});
        if (applyRef) applyRef.current = apply;
    }, [skins, state, applyRef]);
    useLayoutEffect(
        () => () => {
            for (const s of skins.values()) s.dispose();
        },
        [skins],
    );

    return (
        <group>
            {pieces.map((p, i) => {
                const skin = skins.get(p.made) as Skin;
                return <Copies key={`${i}`} geometry={p.geometry} matrices={p.matrices} material={skin.face} shadow={!skin.clear} />;
            })}
        </group>
    );
}
