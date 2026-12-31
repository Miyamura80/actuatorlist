import { expect, test } from "bun:test";
import { getActuator } from "@/catalog";
import { partKind } from "@/catalog/part-kind";
import { PRESETS } from "@/engineering/arm-torque";
import { findPage } from "@/server/agent/pages";
import { armJointLists } from "@/server/agent/robot-types/arm-picks";
import { kneeWorkedExample } from "@/server/agent/robot-types/knee";
import {
    ARM_GUIDE_PATH,
    INCOMPLETE_PARTS,
    LEG_KNEE_NM,
    QDD_GUIDE_PATH,
    ROBOT_SHORTLISTS,
    gearRatio,
} from "@/server/agent/robot-types/shortlists";
import { get } from "./agent-helpers";

test("part kinds separate complete joints from parts that need others", () => {
    const kind = (id: string) => {
        const a = getActuator(id);
        if (!a) throw new Error(`missing ${id}`);
        return partKind(a);
    };
    expect(kind("cubemars-ak80-9")).toBe("joint");
    expect(kind("nabtesco-rv-42n")).toBe("reducer");
    expect(kind("cubemars-ri80-v2-kv75")).toBe("motor_kit");
    expect(kind("allied-motion-megaflux-mf0127")).toBe("motor_kit");
    expect(kind("elephant-mc17")).toBe("geared_motor");
    expect(kind("odrive-s1")).toBe("drive_board");
});

test("each shortlist crosses brands and holds only priced joints rated for the load", () => {
    expect(ROBOT_SHORTLISTS.map((l) => l.type.torqueNm)).toEqual([7.4, 12.7, 33.9]);
    const incomplete = new Set(INCOMPLETE_PARTS.flatMap((k) => k.parts));
    for (const { type, rows } of ROBOT_SHORTLISTS) {
        expect(rows.length).toBeGreaterThanOrEqual(4);
        expect(new Set(rows.map((a) => a.brand)).size).toBe(rows.length);
        for (const a of rows) {
            expect(incomplete.has(a)).toBe(false);
            expect(a.rated_torque_nm ?? 0).toBeGreaterThanOrEqual(type.torqueNm);
            expect(a.price_usd).not.toBeNull();
            expect(a.weight_g).not.toBeNull();
            if (type.id === "quadruped") expect(gearRatio(a)).toBeLessThanOrEqual(10);
        }
    }
});

test("the catalog twin carries the shortlists and the incomplete parts", async () => {
    const md = await (await get("/actuators.md")).text();
    expect(md).toContain(`### Quadruped legs: ${LEG_KNEE_NM} N·m rated or more`);
    expect(md).toContain("### Parts that are not complete joints");
});

test("the QDD guide compares the three parts and marks unknown conditions", async () => {
    const page = findPage(QDD_GUIDE_PATH);
    expect(page?.description.length).toBeLessThanOrEqual(160);
    const html = await (await get(QDD_GUIDE_PATH)).text();
    expect(html.match(/class="ga-col-photo"/g)).toHaveLength(3);
    const md = await (await get(`${QDD_GUIDE_PATH}.md`)).text();
    expect(md).not.toContain("{{");
    expect(md).toContain("| Rated torque | 4 N·m | 9 N·m | 7.5 N·m |");
    expect(md).toContain("| GIM8108-8 | Unknown | Unknown |");
    expect(await (await get("/sitemap.xml")).text()).toContain(QDD_GUIDE_PATH);
    expect(await (await get("/llms.txt")).text()).toContain(`${QDD_GUIDE_PATH}.md`);
});

test("a deeper knee bend leaves no rated fit", () => {
    const md = kneeWorkedExample();
    expect(md).toContain("0.20 m: 92.2 N·m");
    expect(md.match(/\*\*rated\*\*/g)).toHaveLength(1);
    expect(md).toMatch(/TCHL-25X.*\| \*\*rated\*\* \| peak only \| peak only \|/);
    expect(md).toContain("no part covers the load on rated torque");
    expect(md).toContain("0.18 m behind the knee");
});

test("the arm guide lists only parts rated for each joint's load", async () => {
    for (const { arm } of PRESETS.slice(0, 2))
        for (const joint of armJointLists(arm)) {
            expect(joint.rows.length).toBeGreaterThanOrEqual(3);
            for (const a of joint.rows)
                expect(a.rated_torque_nm ?? 0).toBeGreaterThanOrEqual(joint.torqueNm);
        }
    // The guide's rule: a servo up to about 1.5 N·m, a BLDC joint above it. Each
    // pick also stays within the mass the example arm assumes at that joint.
    for (const { arm } of PRESETS)
        armJointLists(arm).forEach(({ cheapest, torqueNm }, i) => {
            if (!cheapest) return;
            expect(cheapest.category === "smart_servo").toBe(torqueNm <= 1.5);
            if (i > 0)
                expect(cheapest.weight_g ?? 0).toBeLessThanOrEqual(
                    (arm.links[i - 1]?.actuatorMass ?? 0) * 1000,
                );
        });
    const html = await (await get(ARM_GUIDE_PATH)).text();
    expect(html.match(/name="ag-arm"/g)).toHaveLength(PRESETS.length);
    expect(findPage(ARM_GUIDE_PATH)?.description.length).toBeLessThanOrEqual(160);
    const md = await (await get(`${ARM_GUIDE_PATH}.md`)).text();
    expect(md).not.toContain("{{");
    expect(md).toContain("### Mobile manipulator, 2 kg: shoulder, 33.9 N·m");
    expect(await (await get("/sitemap.xml")).text()).toContain(ARM_GUIDE_PATH);
    expect(await (await get("/llms.txt")).text()).toContain(`${ARM_GUIDE_PATH}.md`);
});
