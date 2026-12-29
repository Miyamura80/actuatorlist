import type { RobotKind } from "../../src/lib/robot-art";
import type { RobotMaterial } from "../../src/three/looks/robot-file";
import { type Island, type Mesh, islands } from "./mesh";
import { type PatchNormals, fillLettering, plainPane } from "./repair";

// What each body in the makers' files is made of. A file holds several bodies;
// `i` counts them from the largest. null leaves the body out.
type Rule = (file: string, body: Island, i: number) => RobotMaterial | null;

export const RULES: Record<RobotKind, Rule> = {
    humanoid(file, _, i) {
        if (file === "logo_link") return null;
        if (/^(head_link|pelvis)$|hand|ankle|waist|wrist_yaw|wrist_pitch/.test(file)) return "dark";
        if (file === "left_hip_pitch_link") return i === 1 ? "joint" : "dark";
        if (file === "left_hip_roll_link" || file === "left_shoulder_yaw_link") return i === 1 ? "joint" : "shell";
        if (file === "left_knee_link") return i < 2 ? "shell" : i === 3 ? "joint" : "dark";
        if (file === "left_hip_yaw_link" || file === "torso_link_rev_1_0") return i === 0 ? "shell" : "dark";
        return "shell";
    },
    // The camera, lamp and lettering on the Go2's front are left out: nothing
    // there may read as a face.
    quadruped(file, { lo, hi }, i) {
        const [x, y, z] = lo.map((l, k) => (l + hi[k]) / 2);
        const frontCorner = x > 0.25 && Math.abs(y) > 0.05;
        switch (file) {
            case "base_0":
            case "base_2":
                return "glass";
            case "base_3":
                return frontCorner ? "dark" : null;
            case "base_4":
                if (i === 0) return "shell";
                if (x > 0.32 || (z > 0.01 && x < 0.31 && !frontCorner)) return null;
                return "dark";
            case "hip_0":
                return i === 0 ? "shell" : "metal";
            case "hip_1":
                return i === 0 ? "dark" : "joint";
            case "thigh_1":
                return i === 2 ? "shell" : "dark";
            case "thigh_0":
            case "calf_0":
                return "shell";
            case "base_1":
            case "calf_1":
                return "dark";
            default:
                return "rubber";
        }
    },
    robot_arm: (file) => (/^model2__[58]$/.test(file) ? "shell" : "dark"),
};

// Changes to a file's faces before it is split into bodies.
export function repair(kind: RobotKind, file: string, mesh: Mesh, normals: PatchNormals): void {
    if (kind !== "quadruped") return;
    if (file === "base_2.obj") mesh.faces = plainPane(mesh.points, islands(mesh)[2].faces);
    if (file !== "base_4.obj") return;
    // The name along the flank, then the model on the shoulder.
    for (const side of [1, -1] as const)
        mesh.faces = fillLettering(mesh, { lo: [-0.12, side > 0 ? 0.06 : -0.11, 0.008], hi: [0.105, side > 0 ? 0.11 : -0.06, 0.056], side, wall: 0.94 }, normals);
    for (const side of [1, -1] as const)
        mesh.faces = fillLettering(mesh, { lo: [0.265, side > 0 ? 0.028 : -0.055, 0.016], hi: [0.31, side > 0 ? 0.055 : -0.028, 0.05], side, wall: 0.4 }, normals);
}

// The G1's face opening holds a dark visor the source mesh leaves out: a
// rounded shell, narrower towards the chin. Adds its points to the mesh.
export function visor(mesh: Mesh): number[] {
    const ROWS = 24;
    const TURNS = 48;
    const [cx, cy, cz] = [0.004, 0, 0.437];
    const [rx, ry, rz] = [0.056, 0.058, 0.075];
    const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
    const first = mesh.points.length / 3;
    for (let i = 0; i <= ROWS; i++)
        for (let j = 0; j < TURNS; j++) {
            const v = -Math.PI / 2 + (i / ROWS) * Math.PI;
            const u = (j / TURNS) * 2 * Math.PI;
            const c = pow(Math.max(0, Math.cos(v)), 0.8);
            mesh.points.push(
                cx + rx * c * pow(Math.cos(u), 0.85),
                cy + ry * c * pow(Math.sin(u), 0.85) * (0.72 + 0.28 * (i / ROWS)),
                cz + rz * pow(Math.sin(v), 0.8),
            );
        }
    const faces: number[] = [];
    for (let i = 0; i < ROWS; i++)
        for (let j = 0; j < TURNS; j++) {
            const a = first + i * TURNS + j;
            const b = first + i * TURNS + ((j + 1) % TURNS);
            if (i) faces.push(a, b, b + TURNS);
            if (i < ROWS - 1) faces.push(a, b + TURNS, a + TURNS);
        }
    return faces;
}
