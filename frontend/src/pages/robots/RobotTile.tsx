import { useState } from "react";
import { figurePoster } from "../../three/kit-ui";
import type { Robot } from "../../types";

// The product photo, or our picture of that kind of robot when there is none
// or it fails to load.
export function RobotTile({ robot, alt = "" }: { robot: Robot; alt?: string }) {
    const [failed, setFailed] = useState<string | null>(null);
    if (robot.image_url && failed !== robot.image_url) {
        return (
            <span className="rb-tile" data-fit={robot.image_fit ?? "contain"}>
                <img src={robot.image_url} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(robot.image_url ?? null)} />
            </span>
        );
    }
    if (robot.image_fallback === "blank") return <span className="rb-tile rb-tile-none">No photo yet</span>;
    return (
        <span className="rb-tile rb-tile-figure">
            <img src={figurePoster(robot.kind)} alt="" loading="lazy" decoding="async" />
        </span>
    );
}
