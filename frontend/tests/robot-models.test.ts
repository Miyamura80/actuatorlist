import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import type { RobotKind } from "../src/lib/robot-art";
import { linkFrames, parseRobot, placePieces } from "../src/three/looks/robot-file";
import { robotDrives } from "../src/three/looks/robot-drives";
import { CYAN } from "../src/three/looks/palette";
import { BANDS, DRIVES, OPENED, POSES } from "../src/three/looks/robot-poses";

const dir = new URL("../public/robot-models/", import.meta.url);
const KINDS = Object.keys(POSES) as RobotKind[];
const load = async (kind: RobotKind) => parseRobot(await Bun.file(new URL(`${kind}.bin`, dir)).arrayBuffer());

describe("robot models", () => {
    test("poses, drives and cutaways name real joints and links", async () => {
        for (const kind of KINDS) {
            const file = await load(kind);
            const joints = new Set(file.nodes.map((n) => n.joint));
            const links = new Set(file.nodes.map((n) => n.name));
            for (const j of Object.keys(POSES[kind])) expect(joints).toContain(j);
            for (const [link] of [...DRIVES[kind], ...(kind === "robot_arm" ? BANDS : [])]) expect(links).toContain(link);
            expect([...links].some((l) => OPENED[kind].test(l))).toBe(true);
        }
    });

    test("every robot stands the right size, its faces wound outwards", async () => {
        const height: Record<RobotKind, [number, number]> = { robot_arm: [300, 800], humanoid: [1200, 1400], quadruped: [350, 600] };
        for (const kind of KINDS) {
            const file = await load(kind);
            let [low, high, agree, all] = [Infinity, -Infinity, 0, 0];
            const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
            for (const { geometry } of placePieces(file, linkFrames(file, POSES[kind]))) {
                const p = geometry.getAttribute("position");
                const index = geometry.index as NonNullable<typeof geometry.index>;
                for (let i = 0; i < p.count; i++) {
                    low = Math.min(low, p.getY(i));
                    high = Math.max(high, p.getY(i));
                }
                for (let i = 0; i < index.count; i += 3) {
                    a.fromBufferAttribute(p, index.getX(i));
                    b.fromBufferAttribute(p, index.getX(i + 1)).sub(a);
                    c.fromBufferAttribute(p, index.getX(i + 2)).sub(a);
                    n.fromBufferAttribute(geometry.getAttribute("normal"), index.getX(i));
                    if (b.cross(c).dot(n) > 0) agree++;
                    all++;
                }
            }
            expect(high - low).toBeGreaterThan(height[kind][0]);
            expect(high - low).toBeLessThan(height[kind][1]);
            expect(agree / all).toBeGreaterThan(0.95);
        }
    });

    test("every joint drive has a cyan body, placed on the robot", async () => {
        for (const kind of KINDS) {
            const file = await load(kind);
            const pieces = robotDrives(kind, linkFrames(file, POSES[kind]));
            const cyan = pieces.filter((p) => p.finish.color === CYAN);
            expect(cyan).toHaveLength(DRIVES[kind].length + (kind === "robot_arm" ? BANDS.length : 0));
            for (const { geometry } of cyan) {
                geometry.computeBoundingSphere();
                expect(geometry.boundingSphere?.center.length()).toBeLessThan(1500);
                expect(geometry.boundingSphere?.radius).toBeGreaterThan(5);
            }
        }
    });

    test("the makers' licences ship with the models", async () => {
        const notice = await Bun.file(new URL("NOTICE.txt", dir)).text();
        for (const line of ["Unitree G1", "Unitree Go2", "I2RT YAM", "Redistributions in binary form", "Permission is hereby granted"]) expect(notice).toContain(line);
    });
});
