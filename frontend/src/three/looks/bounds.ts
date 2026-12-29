import { Euler, Matrix4, Vector3 } from "three";
import { explodedPosition, partExtent, partProgress, sampleTrack } from "../../../../src/supply-chain/scenes/motion";
import type { PartShape, PartSpec, ProcessLoopSpec, Vec3 } from "../../../../src/supply-chain/scenes/spec";

// Outline points used to frame a scene: both rims of each part's bounding
// cylinder, placed. Far tighter than the corners of one big box.

const RIM = 16;

function rims(shape: PartShape, position: Vec3, rotation: Vec3 = [0, 0, 0], scale = 1): Vector3[] {
    const { r, h } = partExtent(shape);
    const place = new Matrix4().makeRotationFromEuler(new Euler(...rotation)).scale(new Vector3(scale, scale, scale)).setPosition(...position);
    const out: Vector3[] = [];
    const flat = shape.component === "block" ? shape.props : null;
    for (const z of [-h, h]) {
        if (flat) {
            for (const x of [-flat.width / 2, flat.width / 2])
                for (const y of [-flat.height / 2, flat.height / 2]) out.push(new Vector3(x, y, z).applyMatrix4(place));
            continue;
        }
        // A lone arc only sweeps its own angle.
        const arc = shape.component === "arc-segment" && (shape.props.count ?? 1) === 1 ? shape.props : null;
        for (let i = 0; i < RIM; i++) {
            const a = arc ? (i / (RIM - 1) - 0.5) * arc.angle : (i / RIM) * Math.PI * 2;
            if (arc) out.push(new Vector3(arc.inner * Math.cos(a), arc.inner * Math.sin(a), z).applyMatrix4(place));
            out.push(new Vector3(r * Math.cos(a), r * Math.sin(a), z).applyMatrix4(place));
        }
    }
    return out;
}

export function explodePoints(parts: PartSpec[], t: number, stagger: number, turn: Euler): Vector3[] {
    return parts.flatMap((p, i) =>
        rims(p, explodedPosition(p, partProgress(t, i, parts.length, stagger)), p.assembled?.rotation).map((v) => v.applyEuler(turn)));
}

const PHASES = 24;

// Everything a loop shows over one cycle, sampled so turning and travelling
// actors are framed where they really go.
export function loopPoints(loop: ProcessLoopSpec): Vector3[] {
    const out: Vector3[] = [];
    for (const a of loop.actors) {
        const moves = a.track.some((k) => k.position !== undefined || k.rotation !== undefined || k.scale !== undefined);
        for (let i = 0; i < (moves ? PHASES : 1); i++) {
            const s = sampleTrack(a.track, i / PHASES, a.assembled);
            if (moves && s.opacity < 0.05) continue;
            out.push(...rims(a, s.position, s.rotation, s.scale));
        }
    }
    for (const p of loop.particles ?? []) {
        const c = p.center ?? [0, 0, 0];
        const axis = p.axis ?? "y";
        for (let i = 0; i < PHASES; i++) {
            const s = sampleTrack(p.track, i / PHASES);
            if (s.opacity < 0.05) continue;
            // Aligning powder spreads along its axis by the track's scale.
            const [w, h, d] = p.size.map((v, k) => (p.mode === "align" && "xyz"[k] === axis ? v * s.scale : v)) as Vec3;
            for (const x of [-0.5, 0.5])
                for (const y of [-0.5, 0.5])
                    for (const z of [-0.5, 0.5])
                        out.push(new Vector3(c[0] + s.position[0] + x * w, c[1] + s.position[1] + y * h, c[2] + s.position[2] + z * d));
        }
    }
    return out;
}
