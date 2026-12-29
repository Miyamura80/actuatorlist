import type { RobotKind } from "../../lib/robot-art";
import type { Vec3 as V3 } from "../../lib/robot-art/math";
import type { Pose } from "./robot-file";

// How each robot stands, and where its drives sit.

// The same angles on several legs or both sides.
const each = (names: string[], pose: Pose): Pose => Object.fromEntries(names.flatMap((n) => Object.entries(pose).map(([j, q]) => [`${n}_${j}_joint`, q])));
const LEGS = ["FL", "FR", "RL", "RR"];
const stand = (thigh: number, calf: number) => each(LEGS, { thigh, calf });

// One leg of the humanoid, sole kept level.
const step = (side: "left" | "right", hip: number, knee: number): Pose => each([side], { hip_pitch: hip, knee, ankle_pitch: -hip - knee });
const reach = (side: "left" | "right", pitch: number, elbow: number, roll = 0.12): Pose =>
    each([side], { shoulder_pitch: pitch, shoulder_roll: side === "left" ? roll : -roll, elbow });

export const POSES: Record<RobotKind, Pose> = {
    robot_arm: { joint1: -0.1, joint2: 1.0, joint3: 1.2, joint4: -0.3, left_finger: 0.01, right_finger: -0.01 },
    humanoid: { ...step("left", -0.08, 0.16), ...step("right", -0.02, 0.1), ...reach("left", 0, 0.35), ...reach("right", 0, 0.35) },
    quadruped: stand(0.8, -1.55),
};

// Where the camera stands.
export const DIRS: Record<RobotKind, [number, number, number]> = {
    robot_arm: [0.3, 0.26, 0.9],
    humanoid: [0.86, 0.14, 0.52],
    quadruped: [0.5, 0.3, 0.86],
};

// Joint drives: the link they sit in, their centre and axis there, radius and
// length, all in metres.
export type Drive = [link: string, centre: V3, axis: V3, r: number, length: number];
export const DRIVES: Record<RobotKind, Drive[]> = {
    robot_arm: [
        ["arm", [0, 0, 0.034], [0, 0, 1], 0.026, 0.04],
        ["link_2", [0, 0, 0], [0, 0, 1], 0.025, 0.042],
        ["link_3", [0, 0, 0], [0, 0, 1], 0.025, 0.042],
        ["link_4", [0, 0, 0], [0, 0, 1], 0.022, 0.036],
    ],
    humanoid: (["left", "right"] as const).flatMap((s): Drive[] => {
        const y = s === "left" ? 1 : -1;
        return [
            [`${s}_hip_pitch_link`, [0, y * 0.03, 0], [0, y, 0], 0.04, 0.05],
            [`${s}_hip_roll_link`, [0, 0, 0], [1, 0, 0], 0.036, 0.05],
            [`${s}_hip_yaw_link`, [0, 0, -0.03], [0, 0, 1], 0.034, 0.05],
            [`${s}_knee_link`, [0, 0, 0], [0, y, 0], 0.038, 0.045],
            [`${s}_shoulder_pitch_link`, [0, y * 0.03, -0.01], [0, y, 0], 0.026, 0.04],
            [`${s}_shoulder_roll_link`, [0, 0, 0], [1, 0, 0], 0.025, 0.04],
            [`${s}_shoulder_yaw_link`, [0, 0, 0], [0, 0, 1], 0.024, 0.04],
            [`${s}_elbow_link`, [0, 0, 0], [0, y, 0], 0.025, 0.04],
        ];
    }),
    quadruped: LEGS.flatMap((l): Drive[] => {
        const x = l.startsWith("F") ? 1 : -1;
        const y = l.endsWith("L") ? 1 : -1;
        return [
            [`${l}_hip`, [-x * 0.075, 0, 0], [x, 0, 0], 0.04, 0.04],
            [`${l}_hip`, [0, y * 0.002, 0], [0, y, 0], 0.04, 0.034],
            [`${l}_thigh`, [0, -y * 0.02, 0], [0, y, 0], 0.038, 0.04],
        ];
    }),
};

// Bands around the arm's outer motors, in the same terms.
export const BANDS: Drive[] = [
    ["arm", [0, 0, 0.05], [0, 0, 1], 0.0295, 0.004],
    ["link_5", [0, 0, -0.03], [0, 0, 1], 0.0295, 0.004],
    ["link_6", [0, 0, 0], [0, 0, 1], 0.0295, 0.004],
];

// Links the cutaway opens, on the side facing the viewer.
export const OPENED: Record<RobotKind, RegExp> = {
    robot_arm: /^(arm|link_[1-4])$/,
    humanoid: /^(right_(hip|knee|shoulder|elbow)|torso)/,
    quadruped: /^(base|FR|RR)/,
};
