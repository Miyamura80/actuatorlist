import type { RobotKind } from "../../lib/robot-art";
import type { Vec3 as V3 } from "../../lib/robot-art/math";
import type { Pose } from "./robot-file";
import type { LookId } from "./types";

// How each robot stands in each look, and where its drives sit.

// The same angles on several legs or both sides.
const each = (names: string[], pose: Pose): Pose => Object.fromEntries(names.flatMap((n) => Object.entries(pose).map(([j, q]) => [`${n}_${j}_joint`, q])));
const LEGS = ["FL", "FR", "RL", "RR"];
const stand = (thigh: number, calf: number) => each(LEGS, { thigh, calf });

// One leg of the humanoid, sole kept level.
const step = (side: "left" | "right", hip: number, knee: number): Pose => each([side], { hip_pitch: hip, knee, ankle_pitch: -hip - knee });
const reach = (side: "left" | "right", pitch: number, elbow: number, roll = 0.12): Pose =>
    each([side], { shoulder_pitch: pitch, shoulder_roll: side === "left" ? roll : -roll, elbow });

export const POSES: Record<RobotKind, Record<LookId, Pose>> = {
    robot_arm: {
        studio: { joint1: -0.25, joint2: 0.95, joint3: 1.3, joint4: -0.45, left_finger: 0.02, right_finger: -0.02 },
        closeup: { joint1: -0.5, joint2: 1.1, joint3: 1.35, joint4: -0.5, left_finger: 0.034, right_finger: -0.034 },
        section: { joint1: -0.1, joint2: 1.0, joint3: 1.2, joint4: -0.3, left_finger: 0.01, right_finger: -0.01 },
        xray: { joint1: -0.35, joint2: 1.2, joint3: 1.6, joint4: -0.5, left_finger: 0.03, right_finger: -0.03 },
    },
    humanoid: {
        studio: { ...step("left", -0.12, 0.24), ...step("right", 0.04, 0.12), ...reach("left", 0.15, 0.75), ...reach("right", -0.1, 0.9) },
        closeup: { ...step("left", -0.3, 0.5), ...step("right", 0.12, 0.2), ...reach("left", 0.4, 0.5), ...reach("right", -0.5, 0.3) },
        section: { ...step("left", -0.08, 0.16), ...step("right", -0.02, 0.1), ...reach("left", 0, 0.35), ...reach("right", 0, 0.35) },
        xray: { ...step("left", -0.2, 0.4), ...step("right", 0.1, 0.15), ...reach("left", 0.2, 0.9), ...reach("right", -0.2, 0.7) },
    },
    quadruped: {
        studio: stand(0.85, -1.62),
        closeup: { ...stand(0.8, -1.5), FL_thigh_joint: 0.5, FL_calf_joint: -1.75 },
        section: stand(0.8, -1.55),
        xray: stand(0.95, -1.8),
    },
};

// Joint drives: the link they sit in, their centre and axis there, radius and
// length, all in metres.
type Drive = [link: string, centre: V3, axis: V3, r: number, length: number];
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

// The arm's motors are part of its links, so a slim band marks each one.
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
