import {
    Color,
    DataTexture,
    DoubleSide,
    LineBasicMaterial,
    type Material,
    MeshStandardMaterial,
    MeshToonMaterial,
    NearestFilter,
    Plane,
    RedFormat,
    type ShaderMaterial,
    Vector3,
} from "three";
import type { PartLook, PartState } from "../scene/look";
import { CORE_CYAN, CYAN as ACCENT, type Finish } from "./palette";
import { type Wedge, cutMaterial, glassMaterial, inkMaterial } from "./shaders";
import type { LookId } from "./types";

// The materials one piece of a part wears in a look, and how they answer to
// hover, selection, glow and fades.
export interface Skin {
    face: Material;
    // Drawn with the same geometry on its back faces.
    cut?: ShaderMaterial;
    // Drawn on the outline hull.
    ink?: ShaderMaterial;
    edge?: LineBasicMaterial;
    apply(look: PartLook): void;
    // Slice the piece on one plane and show its inside, hollow.
    open?(plane: Plane): void;
    dispose(): void;
}

const CYAN = new Color(ACCENT);
const BLACK = new Color(0);
const OUTLINE = "#9ba4a6";
// Outline of a cyan part, dark as in the original drawings.
const ACCENT_LINE = "#03302f";

const LIFT: Record<PartState, number> = { rest: 0, hover: 0.18, selected: 0.42, dim: 0 };
const FADE: Record<PartState, number> = { rest: 1, hover: 1, selected: 1, dim: 0.14 };

export interface SkinOptions {
    finish: Finish;
    // This part is cut open (section look only).
    wedge?: Wedge;
    // Stays solid in the X-ray look even if its material is a shell.
    solid?: boolean;
    // Hatch spacing in mm.
    hatch: number;
    ghost?: boolean;
    accent?: boolean;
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

function litSkin({ finish: f, wedge, hatch }: SkinOptions, section: boolean): Skin {
    const face = new MeshStandardMaterial({
        color: f.color,
        metalness: section ? f.metal * 0.75 : f.metal,
        roughness: section ? Math.max(0.42, f.rough) : f.rough,
        side: f.opacity === undefined ? undefined : DoubleSide,
    });
    const cut = wedge ? cutMaterial(f.flat, wedge, hatch) : undefined;
    if (wedge) {
        face.clippingPlanes = [new Plane(), new Plane()];
        face.clipIntersection = true;
        face.clipShadows = true;
    }
    const base = new Color(f.color);
    return {
        face,
        cut,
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
                cut.uniforms.lift.value = LIFT[state];
                cut.uniforms.opacity.value = opacity;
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
    const planes = (skin.face as MeshStandardMaterial).clippingPlanes as Plane[] | null;
    if (!planes?.length) return;
    [wedge.a, wedge.b].forEach((n, i) => {
        const p = planes[i] as Plane;
        p.normal.copy(n).negate();
        p.constant = n.dot(wedge.apex);
    });
}

let ramp: DataTexture | null = null;
function toonRamp(): DataTexture {
    if (!ramp) {
        ramp = new DataTexture(new Uint8Array([150, 205, 255]), 3, 1, RedFormat);
        ramp.magFilter = NearestFilter;
        ramp.minFilter = NearestFilter;
        ramp.needsUpdate = true;
    }
    return ramp;
}

function isoSkin({ finish: f, accent }: SkinOptions): Skin {
    const face = new MeshToonMaterial({
        color: f.flat,
        gradientMap: toonRamp(),
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
    });
    const ink = inkMaterial(OUTLINE);
    const edge = new LineBasicMaterial({ color: accent ? ACCENT_LINE : CORE_CYAN, transparent: true, toneMapped: false });
    const base = new Color(f.flat);
    return {
        face,
        ink,
        edge,
        apply(look) {
            const state = look.state ?? "rest";
            const glow = look.glow ?? 0;
            face.color.copy(base).lerp(CYAN, Math.max(LIFT[state], glow * 0.35));
            const opacity = (look.opacity ?? 1) * (state === "dim" ? 0.22 : 1) * (f.opacity ?? 1);
            fadeTo(face, opacity);
            ink.uniforms.opacity.value = Math.min(1, (look.opacity ?? 1) * (state === "dim" ? 0.25 : 1));
            fadeTo(ink, ink.uniforms.opacity.value as number);
            edge.opacity = 0.42 * (ink.uniforms.opacity.value as number);
            edge.visible = edge.opacity > 0.01;
        },
        dispose() {
            face.dispose();
            ink.dispose();
            edge.dispose();
        },
    };
}

function xraySkin(options: SkinOptions): Skin {
    const { finish: f, solid } = options;
    if ((!f.shell && !options.ghost) || solid) {
        const skin = litSkin({ ...options, wedge: undefined }, false);
        const face = skin.face as MeshStandardMaterial;
        const own = new Color(f.color);
        return {
            ...skin,
            apply(look) {
                skin.apply(look);
                // Solid parts carry a little light of their own so they read
                // through the glass on a black ground.
                if (!f.emits) face.emissive.add(own.clone().multiplyScalar(0.16));
            },
        };
    }
    return glassSkin(CORE_CYAN);
}

function glassSkin(tint: string): Skin {
    const glass = glassMaterial(tint);
    const edge = new LineBasicMaterial({ color: CORE_CYAN, transparent: true, depthWrite: false });
    const cool = new Color(tint);
    return {
        face: glass,
        edge,
        apply(look) {
            const state = look.state ?? "rest";
            const opacity = (look.opacity ?? 1) * (state === "dim" ? 0.3 : 1);
            glass.uniforms.opacity.value = opacity;
            glass.uniforms.lift.value = LIFT[state] + (look.glow ?? 0) * 0.4;
            (glass.uniforms.tint.value as Color).copy(cool).lerp(CYAN, (look.glow ?? 0) * 0.7);
            glass.visible = opacity > 0.01;
            edge.opacity = opacity * (0.2 + LIFT[state]);
            edge.visible = glass.visible;
        },
        dispose() {
            glass.dispose();
            edge.dispose();
        },
    };
}

export function createSkin(id: LookId, options: SkinOptions): Skin {
    if (id === "iso") return isoSkin(options);
    if (id === "xray") return xraySkin(options);
    if (id === "studio" && options.ghost) return glassSkin(options.finish.color);
    return litSkin(options, id === "section");
}

export const newWedge = (): Wedge => ({ apex: new Vector3(), a: new Vector3(0, 1, 0), b: new Vector3(0, 0, 1) });
