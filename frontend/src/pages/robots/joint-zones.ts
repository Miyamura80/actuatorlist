import type { Robot, RobotKind } from "../../types";

// A joint of the pictured robot: which of a robot's joint roles sit there, and
// where it is in the robot-figure picture, in percent. `on` is the same point
// on the 3D model (link, then metres from it), which the test uses to check
// `at` after the picture changes.
export interface JointZone {
    name: string;
    side: "left" | "right";
    at: [x: number, y: number];
    on: [link: string, offset: [number, number, number]];
    has: (role: string) => boolean;
}

const says = (words: RegExp) => (role: string) => words.test(role);

const HUMANOID: JointZone[] = [
    { name: "Head", side: "right", at: [43.8, 11.2], on: ["torso_link", [0.02, 0, 0.42]], has: says(/head|neck|antenna/i) },
    { name: "Shoulder", side: "left", at: [33.8, 22.6], on: ["right_shoulder_pitch_link", [0, -0.03, -0.01]], has: says(/shoulder|\barms?\b/i) },
    { name: "Elbow", side: "left", at: [31.8, 34.7], on: ["right_elbow_link", [0, 0, 0]], has: says(/elbow|\barms?\b/i) },
    { name: "Wrist", side: "right", at: [59.6, 37], on: ["left_wrist_roll_link", [0, 0, 0]], has: says(/wrist|\barms?\b/i) },
    { name: "Hand", side: "right", at: [67, 41.4], on: ["left_wrist_yaw_link", [0.08, 0, 0]], has: says(/hand|gripper|palm/i) },
    { name: "Waist", side: "right", at: [43.2, 41.1], on: ["waist_yaw_link", [0, 0, 0]], has: says(/waist|spine|body|torso/i) },
    { name: "Hip", side: "left", at: [36.7, 48], on: ["right_hip_pitch_link", [0, -0.03, 0]], has: says(/hip|\blegs\b/i) },
    { name: "Knee", side: "left", at: [35.4, 69.3], on: ["right_knee_link", [0, 0, 0]], has: says(/knee|\blegs\b/i) },
    { name: "Ankle", side: "left", at: [34.7, 87.3], on: ["right_ankle_pitch_link", [0, 0, 0]], has: says(/ankle|\blegs\b/i) },
];

// Makers number arm joints from the base ("J1-J3"), which places a motor more
// exactly than the words around it. A seventh axis is a second shoulder joint.
const axes = (role: string): [from: number, to: number] | null => {
    const m = /[JA](\d)(?:-[JA]?(\d))?/.exec(role);
    return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
};
const SIX = { Base: [1], Shoulder: [2], Elbow: [3], Forearm: [4], Wrist: [5, 6], Gripper: [] };
const SEVEN = { Base: [1], Shoulder: [2, 3], Elbow: [4], Forearm: [5], Wrist: [6, 7], Gripper: [] };

function armZones(seven: boolean): JointZone[] {
    const numbered: Record<string, number[]> = seven ? SEVEN : SIX;
    const zone = (name: string, side: JointZone["side"], at: JointZone["at"], on: JointZone["on"], words: RegExp): JointZone => ({
        name,
        side,
        at,
        on,
        has: (role) => {
            const span = axes(role);
            return span ? (numbered[name] ?? []).some((n) => n >= span[0] && n <= span[1]) : words.test(role);
        },
    });
    return [
        zone("Base", "left", [38.6, 80.1], ["arm", [0, 0, 0.034]], /base|lift|^arm joints/i),
        zone("Shoulder", "left", [40.3, 70.7], ["link_2", [0, 0, 0]], /shoulder|^arm joints/i),
        zone("Elbow", "left", [26.3, 35.8], ["link_3", [0, 0, 0]], /elbow|^arm joints/i),
        zone("Forearm", "right", [48.5, 21.4], ["link_4", [0, 0, 0]], /forearm|^arm joints/i),
        zone("Wrist", "right", [57, 16.7], ["link_5", [0, 0, 0]], /wrist|head|^arm joints/i),
        zone("Gripper", "right", [67.8, 25.7], ["lf_rot", [0, 0, 0]], /gripper/i),
    ];
}

const QUADRUPED: JointZone[] = [
    { name: "Hip, sideways", side: "left", at: [36.4, 21.5], on: ["RR_hip", [0.075, 0, 0]], has: says(/hip x|leg joints/i) },
    { name: "Hip, forward", side: "right", at: [71.5, 26.5], on: ["FR_hip", [0, -0.002, 0]], has: says(/hip y|leg joints/i) },
    { name: "Knee", side: "left", at: [23.4, 22.3], on: ["RR_thigh", [0, 0.02, 0]], has: says(/knee|leg joints/i) },
];

export function zonesOf(kind: RobotKind, joints: Robot["joints"] = []): JointZone[] {
    if (kind === "humanoid") return HUMANOID;
    if (kind === "quadruped") return QUADRUPED;
    return armZones(joints.some((j) => (axes(j.role)?.[1] ?? 0) >= 7));
}

export interface PlacedJoint {
    zone: JointZone;
    joints: Robot["joints"];
}

// The robot's joints from the top of the picture down, so that no two lines
// on one side cross. A motor that serves several joints is listed at each.
export function placeJoints(robot: Robot): PlacedJoint[] {
    return zonesOf(robot.kind, robot.joints)
        .map((zone) => ({ zone, joints: robot.joints.filter((j) => zone.has(j.role)) }))
        .filter((p) => p.joints.length > 0)
        .sort((a, b) => a.zone.at[1] - b.zone.at[1]);
}
