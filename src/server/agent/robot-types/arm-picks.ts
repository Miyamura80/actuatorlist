import { ACTUATORS, type Actuator } from "@/catalog";
import { partKind } from "@/catalog/part-kind";
import { type Arm, jointLoads, jointName } from "@/engineering/arm-torque";
import { ARM_USE_CASES, lightestByBrand, ratedJoints } from "./shortlists";

// The figures behind the robot arm guide, shared by its page and .md twin.

export const PER_JOINT = 4;

export interface ArmJoint {
    name: string;
    torqueNm: number;
    rows: Actuator[];
    // The lowest-priced part rated for the load.
    cheapest: Actuator | undefined;
}

export function armJointLists(arm: Arm): ArmJoint[] {
    return jointLoads(arm).map(({ torqueNm }, i) => ({
        name: jointName(i, arm.links.length),
        torqueNm,
        rows: lightestByBrand(torqueNm, ARM_USE_CASES).slice(0, PER_JOINT),
        cheapest: ratedJoints(torqueNm, ARM_USE_CASES).sort(
            (a, b) => (a.price_usd ?? 0) - (b.price_usd ?? 0),
        )[0],
    }));
}

export const motorType = (a: Actuator): string =>
    a.category === "smart_servo" ? "Smart servo" : "BLDC joint";

const ARM_SERVOS = ACTUATORS.filter(
    (a) =>
        a.category === "smart_servo" &&
        partKind(a) === "joint" &&
        a.availability === "in_production" &&
        a.use_cases.includes("robot_arm"),
);

export const UNRATED_SERVOS = ARM_SERVOS.filter(
    (a) => a.rated_torque_nm === null,
).length;

export function ratedServos() {
    return ARM_SERVOS.flatMap((a) =>
        a.rated_torque_nm !== null && a.peak_torque_nm !== null
            ? [
                  {
                      a,
                      rated: a.rated_torque_nm,
                      stall: a.peak_torque_nm,
                      share: Math.round((a.rated_torque_nm / a.peak_torque_nm) * 100),
                  },
              ]
            : [],
    ).sort((x, y) => x.rated - y.rated);
}
