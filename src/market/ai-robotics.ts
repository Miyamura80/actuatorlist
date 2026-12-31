import { type RobotType, robotLabel } from "./flows";

// What /market follows. No publisher counts these robots as one market, or
// says how many of them run AI, so no AI total is ever given.

export const AI_ROBOTICS_DEFINITION =
    "AI robotics here means the kinds of robot that learned models are now being put into: robot arms, humanoids and quadrupeds.";

// Shown wherever arms stand next to the other two.
export const AI_ARMS_NOTE =
    "We found no published count of robot arms that run AI, so all factory robots count as arms here, fixed programs included. A few of them are not arms, and low-cost research arms are missing.";

export const CONTEXT_NOTE = "Transport robots are there for scale.";

export const AI_SIZE_NOTE =
    "We found no published size for the actuators of AI robotics as a whole, only for humanoids.";

export const ARMS: readonly RobotType[] = ["cobot", "arm"];
export const AI_ROBOTS: readonly RobotType[] = ["humanoid", "quadruped", ...ARMS];

export const isAiRobot = (r: RobotType): boolean => AI_ROBOTS.includes(r);

const SCOPED: Partial<Record<RobotType, string>> = {
    arm: "Other factory arms",
    mobile: "Transport robots",
};

// A robot's name where all robot arms stand together.
export const scopedLabel = (r: RobotType): string => SCOPED[r] ?? robotLabel(r);
