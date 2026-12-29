import { AddEquation, Color, CustomBlending, DoubleSide, BackSide, type Material, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, Plane, Vector3 } from "three";
import type { PartLook, PartState } from "../scene/look";
import { CORE_CYAN, CYAN as ACCENT, type Finish } from "./palette";
import { dress } from "./surface";
import type { LookId } from "./types";

// The materials one piece of a part wears in a look, and how they answer to
// hover, selection, glow and fades.
export interface Skin {
    face: MeshStandardMaterial;
    // Drawn with the same geometry on its back faces.
    cut?: MeshStandardMaterial;
    // Clear bodies let light through, so they cast no shadow.
    clear: boolean;
    apply(look: PartLook): void;
    // Slice the piece on one plane and show its inside, hollow.
    open?(plane: Plane): void;
    dispose(): void;
}

// The quarter taken out of a sectioned part: everything on the positive side
// of both planes through `apex`.
export interface Wedge {
    apex: Vector3;
    a: Vector3;
    b: Vector3;
}

const CYAN = new Color(ACCENT);
const BLACK = new Color(0);

const LIFT: Record<PartState, number> = { rest: 0, hover: 0.18, selected: 0.42, dim: 0 };
const FADE: Record<PartState, number> = { rest: 1, hover: 1, selected: 1, dim: 0.14 };

export interface SkinOptions {
    finish: Finish;
    // This part is cut open (cutaway look only).
    wedge?: Wedge;
    // Stays solid in the glass look even if its material is a shell.
    solid?: boolean;
    // Reach of the part, which sets the scale of its tool marks.
    size: number;
    // The geometry carries its own turning axis.
    own?: boolean;
    ghost?: boolean;
}

function fadeTo(m: Material, opacity: number): void {
    const clear = opacity < 0.995;
    if (m.transparent !== clear) {
        m.transparent = clear;
        m.needsUpdate = true;
    }
    m.opacity = opacity;
    m.depthWrite = opacity > 0.5;
    m.visible = opacity > 0.01;
}

function litSkin({ finish: f, wedge, size, own }: SkinOptions): Skin {
    const face = new MeshStandardMaterial({
        color: f.color,
        metalness: f.metal,
        roughness: f.rough,
        side: f.opacity === undefined ? undefined : DoubleSide,
    });
    dress(face, { grain: f.grain ?? "cast", size, own });
    let cut: MeshStandardMaterial | undefined;
    if (wedge) {
        face.clippingPlanes = [new Plane(), new Plane()];
        face.clipIntersection = true;
        face.clipShadows = true;
        // Freshly milled: brighter and flatter than the part's outer skin.
        cut = new MeshStandardMaterial({
            color: new Color(f.color).lerp(new Color("#ffffff"), 0.12),
            metalness: Math.min(f.metal, 0.6),
            roughness: Math.max(0.36, f.rough),
            side: BackSide,
        });
        dress(cut, { grain: "none", size, cut: true }, { apex: { value: wedge.apex }, na: { value: wedge.a }, nb: { value: wedge.b } });
    }
    const base = new Color(f.color);
    return {
        face,
        cut,
        clear: f.opacity !== undefined,
        apply(look) {
            const state = look.state ?? "rest";
            const glow = look.glow ?? 0;
            face.emissive.copy(BLACK).lerp(CYAN, LIFT[state] * 0.6);
            if (f.emits) face.emissive.copy(base).multiplyScalar(f.emits);
            // Heat, current and light all read as a cyan glow.
            if (glow > 0) face.emissive.lerp(CYAN, glow * 0.14);
            face.color.copy(base).lerp(CYAN, glow * 0.25);
            const opacity = (look.opacity ?? 1) * FADE[state] * (f.opacity ?? 1);
            fadeTo(face, opacity);
            if (cut) {
                cut.emissive.copy(face.emissive);
                fadeTo(cut, opacity);
            }
        },
        open(plane) {
            face.clippingPlanes = [plane];
            face.clipShadows = true;
            face.side = DoubleSide;
        },
        dispose() {
            face.dispose();
            cut?.dispose();
        },
    };
}

// Points the clipping planes at the wedge: a fragment goes only when it is on
// the removed side of both.
export function aimPlanes(skin: Skin, wedge: Wedge): void {
    const planes = skin.face.clippingPlanes;
    if (!planes?.length) return;
    [wedge.a, wedge.b].forEach((n, i) => {
        const p = planes[i] as Plane;
        p.normal.copy(n).negate();
        p.constant = n.dot(wedge.apex);
    });
}

function glassSkin(tint: string, size: number): Skin {
    const face = new MeshStandardMaterial({ color: tint, metalness: 0.14, roughness: 0.05, side: DoubleSide, depthWrite: false, transparent: true });
    face.blending = CustomBlending;
    face.blendEquation = AddEquation;
    face.blendSrc = OneFactor;
    face.blendDst = OneMinusSrcAlphaFactor;
    dress(face, { grain: "none", size, glass: true });
    return {
        face,
        clear: true,
        apply(look) {
            const state = look.state ?? "rest";
            face.opacity = (look.opacity ?? 1) * (state === "dim" ? 0.3 : 1);
            face.visible = face.opacity > 0.01;
            face.emissive.copy(BLACK).lerp(CYAN, LIFT[state] + (look.glow ?? 0) * 0.4);
        },
        dispose: () => face.dispose(),
    };
}

export function createSkin(id: LookId, options: SkinOptions): Skin {
    const { finish: f, ghost, solid, size } = options;
    if (ghost && id !== "section") return glassSkin(CORE_CYAN, size);
    if (id === "xray" && f.shell && !solid) return glassSkin(CORE_CYAN, size);
    return litSkin(options);
}

export const newWedge = (): Wedge => ({ apex: new Vector3(), a: new Vector3(0, 1, 0), b: new Vector3(0, 0, 1) });
