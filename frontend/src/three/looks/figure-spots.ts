import { type BufferAttribute, Matrix4, Vector3 } from "three";
import type { RobotKind } from "../../lib/robot-art";
import type { Vec3 } from "../../lib/robot-art/math";
import { fitPoints } from "./Rig";
import { robotDrives } from "./robot-drives";
import { type RobotFile, linkFrames, placePieces } from "./robot-file";
import { DIRS, POSES } from "./robot-poses";
import { CUTAWAY } from "./types";

// Where points on a robot land in its robot-figure picture, in percent of the
// picture's width and height. /robots stores these beside its joint list; the
// robot-figures test recomputes them so a new pose cannot leave them behind.
export function figureSpots(kind: RobotKind, file: RobotFile, at: [link: string, offset: Vec3][], fov = 26): [x: number, y: number][] {
    const frames = linkFrames(file, POSES[kind]);
    const points = [...placePieces(file, frames), ...robotDrives(kind, frames)].flatMap(({ geometry }) => {
        const p = geometry.getAttribute("position") as BufferAttribute;
        return Array.from({ length: Math.ceil(p.count / 5) }, (_, i) => new Vector3().fromBufferAttribute(p, i * 5));
    });
    const aspect = kind === "humanoid" ? 4 / 5 : 704 / 496;
    const back = new Vector3(...DIRS[kind]).normalize();
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right);
    const tan = Math.tan((fov * Math.PI) / 360);
    const { offset, distance } = fitPoints(points, back, tan, aspect, 1, CUTAWAY.margin);
    return at.map(([link, from]) => {
        const v = new Vector3(...from).applyMatrix4(frames.get(link) ?? new Matrix4()).add(offset);
        const reach = (distance - v.dot(back)) * tan;
        return [50 + (v.dot(right) / (reach * aspect)) * 50, 50 - (v.dot(up) / reach) * 50];
    });
}
