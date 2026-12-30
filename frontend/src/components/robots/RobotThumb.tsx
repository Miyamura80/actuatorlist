import { type ReactNode, useState } from "react";
import type { Robot, RobotKind } from "../../types";
import { RobotArt } from "../RobotArt";

const KIND_LABEL: Record<RobotKind, string> = {
    humanoid: "humanoid robot",
    robot_arm: "robot arm",
    quadruped: "quadruped robot",
};

// Thumbnail: prefer the real product photo, but fall back to the 3D
// render if the (hotlinked) image is missing or fails to load, so a rotated
// or 404'd CDN URL never shows a broken-image icon.
export function RobotThumb({ robot, children }: { robot: Robot; children?: ReactNode }) {
    const [failed, setFailed] = useState(false);
    const showPhoto = Boolean(robot.image_url) && !failed;
    return (
        <div
            className="robot-thumb"
            data-photo={showPhoto ? "true" : "false"}
            data-fit={robot.image_fit ?? "contain"}
        >
            {showPhoto ? (
                <img
                    className="robot-photo"
                    src={robot.image_url ?? undefined}
                    alt={`${robot.name} ${KIND_LABEL[robot.kind]} by ${robot.brand}`}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailed(true)}
                />
            ) : robot.image_fallback === "blank" ? (
                <span className="robot-no-photo">No photo yet</span>
            ) : (
                <RobotArt kind={robot.kind} />
            )}
            {children}
        </div>
    );
}
