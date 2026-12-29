import { lazy } from "react";
import type { RobotKind } from "../lib/robot-art";
import { figurePoster, robotPoster } from "./kit-ui";
import { SceneFrame } from "./SceneFrame";

const RobotCanvas = lazy(() => import("./looks/RobotCanvas"));

// One of the three category robots, cut open to show its actuators. As a
// `figure` it stands whole in a tall frame.
export function RobotScene({ kind, title, figure = false }: { kind: RobotKind; title: string; figure?: boolean }) {
    return (
        <SceneFrame title={title} poster={figure ? figurePoster(kind) : robotPoster(kind)} wake="auto" className={figure ? `x3-figure x3-figure-${kind}` : undefined}>
            {({ visible, onReady }) => <RobotCanvas kind={kind} visible={visible} portrait={!figure && kind === "humanoid"} onReady={onReady} />}
        </SceneFrame>
    );
}
