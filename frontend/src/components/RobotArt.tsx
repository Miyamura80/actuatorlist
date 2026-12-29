import type { RobotKind } from "../lib/robot-art";
import { robotPoster } from "../three/kit-ui";

export type { RobotKind };

// Category robot: a photograph of the cutaway model, its actuators in cyan.
// Decorative; the card around it names the robot.
export function RobotArt({ kind }: { kind: RobotKind }) {
    return <img className="cat-art" data-kind={kind} src={robotPoster(kind)} alt="" decoding="async" loading="lazy" />;
}
