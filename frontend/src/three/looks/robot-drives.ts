import { type BufferGeometry, LatheGeometry, Matrix4, Quaternion, Vector2, Vector3 } from "three";
import type { RobotKind } from "../../lib/robot-art";
import { aroundZ } from "../parts/geometry";
import { CYAN, type Finish } from "./palette";
import { refine } from "./refine";
import { BANDS, DRIVES, type Drive } from "./robot-poses";

// The joint drives inside the robots: our own stand-ins, not the makers'
// internals. Each is an end cap, a cyan body and a bolted output flange.

const CASE: Finish = { color: CYAN, metal: 0.65, rough: 0.34 };
const CAP: Finish = { color: "#323435", metal: 0.7, rough: 0.45 };
const BRIGHT: Finish = { color: "#ccd6d9", metal: 1, rough: 0.18, grain: "satin" };
const BOLT: Finish = { color: "#1f2020", metal: 0.8, rough: 0.4 };
const BAND: Finish = { color: CYAN, metal: 0.6, rough: 0.32, grain: "satin" };

export interface DrivePiece {
    finish: Finish;
    geometry: BufferGeometry;
}

// A solid body turned about z from z0 to z1, its rims rounded.
function turned(r: number, z0: number, z1: number): BufferGeometry {
    const e = Math.min(3.2, (z1 - z0) * 0.3, r * 0.2);
    const rim = (z: number, s: 1 | -1) =>
        [0, 1, 2, 3, 4].map((k) => {
            const t = ((s < 0 ? k : 4 - k) / 4) * (Math.PI / 2);
            return new Vector2(r - e + e * Math.sin(t), z - s * e + s * e * Math.cos(t));
        });
    const lathe = new LatheGeometry([new Vector2(0.001, z0), ...rim(z0, -1), ...rim(z1, 1), new Vector2(0.001, z1)], 80);
    return refine(lathe.rotateX(Math.PI / 2));
}

// From the link's metres to the scene's millimetres, z along the drive's axis.
function placed([link, centre, axis]: Drive, frames: Map<string, Matrix4>): Matrix4 {
    const frame = frames.get(link);
    if (!frame) throw new Error(`robot has no link "${link}"`);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...axis).transformDirection(frame));
    return new Matrix4().compose(new Vector3(...centre).applyMatrix4(frame), turn, new Vector3(1, 1, 1));
}

function drive(radius: number, length: number): DrivePiece[] {
    const [r, l] = [radius * 1000, length * 1000];
    const front = l / 2;
    const bolt = turned(r * 0.065, 0, l * 0.03);
    return [
        { finish: CAP, geometry: turned(r * 0.8, -front, l * 0.1 - front) },
        { finish: CASE, geometry: turned(r, l * 0.1 - front, front) },
        { finish: BRIGHT, geometry: turned(r * 0.55, front, front + l * 0.12) },
        { finish: BRIGHT, geometry: turned(r * 0.2, front + l * 0.12, front + l * 0.2) },
        ...aroundZ(6, r * 0.4, front + l * 0.12).map((m) => ({ finish: BOLT, geometry: bolt.clone().applyMatrix4(m) })),
    ];
}

export function robotDrives(kind: RobotKind, frames: Map<string, Matrix4>): DrivePiece[] {
    const drives = DRIVES[kind].flatMap((d) => {
        const at = placed(d, frames);
        return drive(d[3], d[4]).map((p) => ({ ...p, geometry: p.geometry.applyMatrix4(at) }));
    });
    // The arm's motors are part of its links, so a slim band marks each one.
    const bands = kind === "robot_arm" ? BANDS : [];
    return [
        ...drives,
        ...bands.map((b) => ({ finish: BAND, geometry: turned(b[3] * 1000, b[4] * -500, b[4] * 500).applyMatrix4(placed(b, frames)) })),
    ];
}
