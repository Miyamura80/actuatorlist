import { AddEquation, Color, CustomBlending, DoubleSide, FrontSide, type Material, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, type Plane } from "three";
import { CORE_CYAN, CYAN as ACCENT, type Finish } from "./palette";
import { dress } from "./surface";

export type PartState = "rest" | "hover" | "selected" | "dim";

export interface PartLook {
    state?: PartState;
    // 0..1 glow (a coil switching on).
    glow?: number;
    // 0..1 fade for actors entering or leaving a loop.
    opacity?: number;
}

// The material one piece of a part wears, and how it answers to hover,
// selection, glow and fades.
export interface Skin {
    face: MeshStandardMaterial;
    // Clear bodies let light through, so they cast no shadow.
    clear: boolean;
    apply(look: PartLook): void;
    dispose(): void;
}

const CYAN = new Color(ACCENT);
const BLACK = new Color(0);

const LIFT: Record<PartState, number> = { rest: 0, hover: 0.18, selected: 0.42, dim: 0 };
const FADE: Record<PartState, number> = { rest: 1, hover: 1, selected: 1, dim: 0.14 };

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

// `size` is the reach of the part, which sets the scale of its tool marks.
// `open` slices the piece on one plane and shows its inside, hollow.
export function litSkin(f: Finish, size: number, open?: Plane): Skin {
    const face = new MeshStandardMaterial({
        color: f.color,
        metalness: f.metal,
        roughness: f.rough,
        side: open || f.opacity !== undefined ? DoubleSide : FrontSide,
        clippingPlanes: open ? [open] : null,
        clipShadows: Boolean(open),
    });
    dress(face, { grain: f.grain ?? "cast", size });
    const base = new Color(f.color);
    return {
        face,
        clear: f.opacity !== undefined,
        apply(look) {
            const state = look.state ?? "rest";
            const glow = look.glow ?? 0;
            face.emissive.copy(BLACK).lerp(CYAN, LIFT[state] * 0.6);
            // Heat, current and light all read as a cyan glow.
            if (f.emits) face.emissive.copy(base).multiplyScalar(f.emits * (1 + glow * 0.14));
            else if (glow > 0) face.emissive.lerp(CYAN, glow * 0.14);
            face.color.copy(base).lerp(CYAN, glow * 0.25);
            fadeTo(face, (look.opacity ?? 1) * FADE[state] * (f.opacity ?? 1));
        },
        dispose: () => face.dispose(),
    };
}

// Clear glass, for vessels drawn see-through so the work inside shows.
export function glassSkin(size: number): Skin {
    const face = new MeshStandardMaterial({ color: CORE_CYAN, metalness: 0.14, roughness: 0.05, side: DoubleSide, depthWrite: false, transparent: true });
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
