import { type RobotType, robotLabel } from "./flows";

// What /market follows. No publisher counts these robots as one market, so
// they are listed side by side and never summed.

export const AI_ROBOTICS_DEFINITION =
    "AI robotics here means the robots that learned models are now being put into: humanoids, quadrupeds and robot arms.";

// Shown wherever cobots stand next to the other two.
export const AI_ARMS_NOTE =
    "We found no published count of AI-driven robot arms, so cobots stand in. That includes cobots that run fixed programs, and may miss low-cost research arms.";

export const CONTEXT_NOTE =
    "Other factory robots and transport robots are there for scale. We found no source that says how many of them use AI.";

export const AI_SIZE_NOTE =
    "We found no published size for the actuators of AI robotics as a whole, only for humanoids.";

export const AI_ROBOTS: readonly RobotType[] = ["humanoid", "quadruped", "cobot"];

export const isAiRobot = (r: RobotType): boolean => AI_ROBOTS.includes(r);

const SCOPED: Partial<Record<RobotType, string>> = {
    cobot: "Robot arms (cobots)",
    arm: "Other factory robots",
    mobile: "Transport robots",
};

// A robot's name where AI robots stand apart from the rest.
export const scopedLabel = (r: RobotType): string => SCOPED[r] ?? robotLabel(r);
