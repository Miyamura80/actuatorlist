import robotsRaw from "../../frontend/src/data/robots.json";
import type { Robot, RobotCredit, RobotData, RobotMotor } from "./types";

// Apart from ./index so a page that reads only actuators does not load the
// robots too.
const robotData = robotsRaw as unknown as RobotData;

export const ROBOTS: readonly Robot[] = robotData.robots;
export const ROBOT_MOTORS: Readonly<Record<string, RobotMotor>> = robotData.motors;
export const ROBOT_CREDIT: RobotCredit = robotData.credit;

const robotById = new Map(ROBOTS.map((r) => [r.id, r]));

export function getRobot(id: string): Robot | undefined {
    return robotById.get(id);
}
