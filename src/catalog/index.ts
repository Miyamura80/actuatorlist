import actuatorsRaw from "../../frontend/src/data/actuators.json";
import type { Actuator, Category } from "./types";

export type * from "./types";
export { ROBOT_KINDS } from "./types";

// Single read-only view of the catalog shared by every server surface (REST,
// MCP, llms.txt, sitemap). frontend/src/data/actuators.json is the canonical
// catalog: edit it directly. tests/data/actuators-integrity.test.ts keeps its
// derived fields in step with their inputs.

export const ACTUATORS: readonly Actuator[] = actuatorsRaw as unknown as Actuator[];
export { ROBOTS, ROBOT_CREDIT, ROBOT_MOTORS, getRobot } from "./robots";

export const CATEGORIES: readonly Category[] = [
    {
        slug: "qdd_proprioceptive",
        label: "QDD / Proprioceptive",
        description:
            "Quasi-direct-drive motors with low gear ratios; backdrivable, used in legged robots.",
    },
    {
        slug: "integrated_joint",
        label: "Integrated Joint",
        description:
            "Motor, gearbox, encoder and driver in one housing, sized for arm and humanoid joints.",
    },
    {
        slug: "smart_servo",
        label: "Smart Servo",
        description:
            "Compact bus servos with onboard control, common in hobby and research arms.",
    },
    {
        slug: "harmonic_precision",
        label: "Harmonic / Precision",
        description:
            "Strain-wave (harmonic) gearing with near-zero backlash for precise positioning.",
    },
    {
        slug: "frameless_driver",
        label: "Frameless / Torque Motor",
        description:
            "Frameless and torque motors without gears or electronics, for custom actuator builds.",
    },
    {
        slug: "driver_board",
        label: "Driver Board",
        description:
            "Standalone motor controllers that run a separate motor, for custom actuator builds.",
    },
    {
        slug: "linear_actuator",
        label: "Linear Actuator",
        description:
            "Actuators that push and pull along a line, rated in newtons and millimetres of stroke.",
    },
    {
        slug: "cycloidal_premium",
        label: "Cycloidal / Premium",
        description:
            "Cycloidal and RV reducers for high-torque, shock-tolerant industrial joints.",
    },
];

const actuatorById = new Map(ACTUATORS.map((a) => [a.id, a]));

export function getActuator(id: string): Actuator | undefined {
    return actuatorById.get(id);
}
