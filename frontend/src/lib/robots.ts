import type { Robot, RobotCredit, RobotData, RobotKind, RobotMotor } from "../types";
import { payloadBasisLabel } from "../../../src/catalog/payload";
import raw from "../data/robots.json";

const data = raw as unknown as RobotData;

export const ROBOTS: Robot[] = data.robots;
export const ROBOT_MOTORS: Record<string, RobotMotor> = data.motors;
export const ROBOT_CREDIT: RobotCredit = data.credit;

// One resolved joint row: the motor spec plus how many of it sit at that role.
export interface ResolvedJoint {
    role: string;
    count: number;
    motor: RobotMotor;
}

// Join a robot's joint list against the motor catalog, dropping any joint whose
// motor key is missing so a typo can never crash the render.
export function resolveJoints(robot: Robot): ResolvedJoint[] {
    const out: ResolvedJoint[] = [];
    for (const j of robot.joints) {
        const motor = j.motor ? ROBOT_MOTORS[j.motor] : undefined;
        if (motor) out.push({ role: j.role, count: j.count, motor });
    }
    return out;
}

// Robots whose loadout includes the catalog actuator with this id (via
// RobotMotor.actuator_id), in robots.json order.
export function robotsUsingActuator(actuatorId: string, robots: Robot[] = ROBOTS): Robot[] {
    return robots.filter((r) => resolveJoints(r).some((j) => j.motor.actuator_id === actuatorId));
}

// Total actuator count across a robot's joints (0 when the loadout is unknown).
export function motorCount(robot: Robot): number {
    return robot.joints.reduce((n, j) => n + j.count, 0);
}

// Chart colour per robot type; same hues as the robot-type cards on the home page.
export const KIND_HUE: Record<RobotKind, number> = { humanoid: 262, robot_arm: 210, quadruped: 152 };
export const KIND_COLOR: Record<RobotKind, string> = {
    humanoid: "hsl(262 60% 66%)",
    robot_arm: "hsl(210 70% 62%)",
    quadruped: "hsl(152 55% 52%)",
};

export const KIND_NAME: Record<RobotKind, string> = { humanoid: "Humanoid", robot_arm: "Robot arm", quadruped: "Quadruped" };

// Runtime per charge for battery robots, or null for mains power and for
// unpublished figures. Every chart and card reads runtime through this.
export function runtimeHours(r: Robot): number | null {
    return r.power === "battery" ? (r.runtime_h ?? null) : null;
}

// What the payload covers, or null when it needs no note. Quadrupeds always
// carry on the whole body, so they go unmarked.
export function payloadNote(r: Robot): string | null {
    return r.kind === "quadruped" ? null : payloadBasisLabel(r);
}

// Payload as a share of the robot's own mass, or null when either is missing.
// A per-arm payload stays per arm: makers rarely say what two arms lift
// together, so it is labelled with payloadNote rather than doubled.
export function liftRatio(r: Robot): number | null {
    return r.payload_kg != null && r.weight_kg ? r.payload_kg / r.weight_kg : null;
}

// Sum of peak torque across every joint motor. Null when the loadout is
// unknown, a joint's motor key does not resolve, or any peak is unpublished,
// so a partial loadout is never plotted as a total.
export function totalPeakTorque(r: Robot): number | null {
    const joints = resolveJoints(r);
    if (joints.length === 0 || joints.length !== r.joints.length) return null;
    let total = 0;
    for (const j of joints) {
        if (j.motor.peak_torque_nm == null) return null;
        total += j.count * j.motor.peak_torque_nm;
    }
    return total;
}

// Link to a robot's card that keeps the page's query (such as ?kind=), so a
// chart click inside a filtered view stays filtered.
export function robotCardHref(id: string): string {
    return `${window.location.pathname}${window.location.search}#${id}`;
}

// The page's URL with some query values set (or cleared), keeping the rest.
export function withQuery(patch: Record<string, string | null>, hash = ""): string {
    const q = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
        if (value) q.set(key, value);
        else q.delete(key);
    }
    const qs = q.toString();
    return `${window.location.pathname}${qs ? `?${qs}` : ""}${hash}`;
}

// A robot's side panel over this view, scrolled to the robot behind it.
export function robotPanelHref(id: string): string {
    return withQuery({ sel: id, motor: null }, `#${encodeURIComponent(id)}`);
}

export const actuatorHref = (id: string) => `/actuators/${encodeURIComponent(id)}`;
