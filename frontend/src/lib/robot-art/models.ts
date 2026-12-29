// The humanoid of the guide's labelled diagram, modelled at real-world scale
// (metres, y up, facing +x) with forward kinematics so poses stay physically
// plausible: a Unitree G1-class biped, about 1.3 m tall. Every joint carries a
// detailed actuator with its name and a typical peak torque for that class.
import { M, type Mat4, V, type Vec3 } from "./math";
import { Scene } from "./scene";

// A joint actuator sized to the drum it replaces (radius r, length L).
function joint(s: Scene, c: Vec3, axis: Vec3, r: number, L: number, jn: string, nm: number): void {
    s.motor(c, axis, r * 0.92, L * 0.9, { jn, nm });
}

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

type Axes = [Vec3, Vec3, Vec3];
const axesOf = (m: Mat4): Axes => [M.d(m, X), M.d(m, Y), M.d(m, Z)];

export interface HumanoidPose {
    hipL?: number;
    hipR?: number;
    kneeL?: number;
    kneeR?: number;
    shL?: number;
    shR?: number;
    elL?: number;
    elR?: number;
    x?: number;
}

export function humanoid(q: HumanoidPose = {}): Scene {
    const { hipL = 0.18, hipR = -0.14, kneeL = -0.3, kneeR = -0.12, shL = -0.25, shR = 0.3, elL = 0.45, elR = 0.35, x = 0 } = q;
    const s = new Scene();
    const P = M.T(x, 0.72, 0);
    const PA = axesOf(P);

    // Legs: hip yaw and pitch drums, thigh, knee, shin with a shin guard, foot.
    for (const [side, hip, knee] of [
        [1, hipL, kneeL],
        [-1, hipR, kneeR],
    ]) {
        s.next();
        joint(s, M.p(P, [0, 0, side * 0.1]), Y, 0.045, 0.06, "HIP", 88);
        const H = M.chain(P, M.T(0, -0.06, side * 0.1), M.Rz(hip));
        joint(s, M.p(H, [0, 0, 0]), V.mul(M.d(H, Z), side), 0.058, 0.085, "HIP", 88);
        s.link(M.p(H, [0.005, -0.02, 0]), M.p(H, [0.005, -0.28, 0]), 0.1, 0.115, "shell", { hint: M.d(H, Z), e1: 0.45, e2: 0.4, taper: [1.15, 1.1] });
        const K = M.chain(H, M.T(0, -0.3, 0), M.Rz(knee));
        joint(s, M.p(K, [0, 0, 0]), V.mul(M.d(K, Z), side), 0.052, 0.1, "KNEE", 120);
        s.link(M.p(K, [-0.008, -0.03, 0]), M.p(K, [-0.004, -0.28, 0]), 0.075, 0.085, "dark", { hint: M.d(K, Z), e1: 0.45, e2: 0.45, taper: [1.2, 1.15] });
        s.link(M.p(K, [0.03, -0.06, 0]), M.p(K, [0.028, -0.2, 0]), 0.06, 0.03, "shell", { hint: M.d(K, Z), e1: 0.4, e2: 0.4 });
        // Ankle counter-rotates so the sole stays flat on the floor.
        const A = M.chain(K, M.T(0, -0.3, 0), M.Rz(-(hip + knee)));
        joint(s, M.p(A, [0, 0, 0]), V.mul(M.d(A, Z), side), 0.03, 0.07, "ANKLE", 50);
        s.box(M.p(A, [0.035, -0.045, 0]), axesOf(A), [0.11, 0.024, 0.045], "dark", 0.3, 0.35);
        s.box(M.p(A, [0.035, -0.066, 0]), axesOf(A), [0.112, 0.006, 0.047], "rubber", 0.2, 0.35);
        if (side === 1) {
        }
    }

    // Torso: pelvis, waist actuator, abdomen, chest shell and backpack.
    s.next();
    s.drum(M.p(P, [0, 0.02, 0]), Y, 0.075, 0.1, "dark");
    s.box(M.p(P, [0, -0.02, 0]), PA, [0.07, 0.05, 0.14], "dark", 0.4, 0.4);
    joint(s, M.p(P, [0, 0.1, 0]), Y, 0.07, 0.05, "WAIST", 88);
    s.box(M.p(P, [0, 0.17, 0]), PA, [0.07, 0.06, 0.1], "dark", 0.5, 0.45);
    s.sq(M.p(P, [0, 0.31, 0]), PA, [0.1, 0.13, 0.16], 0.4, 0.45, "shell", { taper: [1.05, 1.12] });
    s.box(M.p(P, [0.098, 0.33, 0]), PA, [0.006, 0.012, 0.07], "accent");
    s.box(M.p(P, [-0.1, 0.3, 0]), PA, [0.035, 0.1, 0.11], "dark", 0.35, 0.35);

    // Arms: shoulder pitch and roll, upper arm, elbow, forearm, hand.
    for (const [side, sh, el] of [
        [1, shL, elL],
        [-1, shR, elR],
    ]) {
        s.next();
        const S = M.chain(P, M.T(0, 0.4, side * 0.2), M.Rz(sh), M.Rx(side * 0.12));
        joint(s, M.p(S, [0, 0, 0]), V.mul(M.d(S, Z), side), 0.05, 0.08, "SHOULDER", 25);
        joint(s, M.p(S, [0, -0.055, side * 0.02]), M.d(S, Y), 0.042, 0.05, "SHOULDER", 25);
        s.link(M.p(S, [0, -0.08, side * 0.02]), M.p(S, [0, -0.22, side * 0.02]), 0.068, 0.072, "shell", { hint: M.d(S, Z), e1: 0.5, e2: 0.5 });
        const E = M.chain(S, M.T(0, -0.24, side * 0.02), M.Rz(el));
        joint(s, M.p(E, [0, 0, 0]), V.mul(M.d(E, Z), side), 0.042, 0.075, "ELBOW", 25);
        s.link(M.p(E, [0, -0.02, 0]), M.p(E, [0, -0.19, 0]), 0.058, 0.06, "dark", { hint: M.d(E, Z), e1: 0.5, e2: 0.5, taper: [1.1, 1.1] });
        s.box(M.p(E, [0.005, -0.245, 0]), axesOf(E), [0.035, 0.045, 0.018], "dark", 0.5, 0.5);
        s.anchor(M.p(E, [0.005, -0.245, 0]), "WRIST");
        if (side === 1) {
        }
    }

    // Head: neck, rounded helmet, glass visor with a status light.
    s.next();
    s.tube(M.p(P, [0, 0.44, 0]), M.p(P, [0, 0.5, 0]), 0.035, 0.035, "dark");
    s.sq(M.p(P, [0, 0.575, 0]), PA, [0.085, 0.095, 0.075], 0.55, 0.7, "shell");
    s.sq(M.p(P, [0.045, 0.58, 0]), PA, [0.048, 0.05, 0.064], 0.45, 0.55, "glass");
    s.box(M.p(P, [0.092, 0.585, 0]), PA, [0.003, 0.005, 0.034], "accent");
    s.tip = M.p(P, [0, 0.67, 0]);
    return s;
}
