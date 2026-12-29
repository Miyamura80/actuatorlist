import { lazy } from "react";
import type { RobotKind } from "../lib/robot-art";
import { robotPoster } from "./kit-ui";
import { SceneFrame } from "./SceneFrame";

const RobotCanvas = lazy(() => import("./looks/RobotCanvas"));

// One of the three category robots, cut open to show its actuators.
export function RobotScene({ kind, title }: { kind: RobotKind; title: string }) {
    return (
        <SceneFrame title={title} poster={robotPoster(kind)} wake="auto">
            {({ visible, onReady }) => <RobotCanvas kind={kind} visible={visible} portrait={kind === "humanoid"} onReady={onReady} />}
        </SceneFrame>
    );
}
