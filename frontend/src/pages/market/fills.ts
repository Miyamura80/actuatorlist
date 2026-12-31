import type { RobotType } from "../../../../src/market";

// The startup treemaps' pale fills, two greens for robot arms, grey for the rest.
export const FILL: Record<RobotType, string> = { humanoid: "#8fb4ff", quadruped: "#d4b8ff", cobot: "#b9f2a1", arm: "#6fae78", mobile: "#737b7d" };
