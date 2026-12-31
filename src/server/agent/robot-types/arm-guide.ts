import { readFileSync } from "node:fs";
import { ACTUATORS } from "@/catalog";
import { partKind } from "@/catalog/part-kind";
import {
    ARM_TORQUE_PATH,
    type Arm,
    PRESETS,
    armToQuery,
    jointLoads,
    jointName,
} from "@/engineering/arm-torque";
import { absoluteUrl } from "../../site";
import { actuatorPath } from "../catalog-md";
import { breadcrumbs } from "../jsonld";
import { mdLink, mdTable, mdText, num, usd } from "../md";
import type { Page } from "../page-types";
import { ARM_GUIDE_PATH, ARM_USE_CASES, lightestByBrand } from "./shortlists";
import { shortlistTable } from "./shortlists-md";

// Motor selection guide for robot arms. Prose is Markdown; every load comes
// from the arm calculator and every part figure from the catalog.

const template = readFileSync(
    new URL("../content/robot-arm-motors.md", import.meta.url),
    "utf8",
).trim();

const PER_JOINT = 4;

function preset(i: number): { label: string; arm: Arm } {
    const found = PRESETS[i];
    if (!found) throw new Error(`Arm guide: no preset ${i}`);
    return found;
}
const DESKTOP = preset(0);
const MOBILE = preset(1);

function loadsTable(): string {
    return mdTable(
        ["Example arm", "Payload", "Reach", "Shoulder", "Elbow", "Wrist"],
        PRESETS.map(({ label, arm }) => [
            mdLink(label, `${ARM_TORQUE_PATH}${armToQuery(arm)}`),
            num(arm.payload, "kg"),
            num(
                arm.links.reduce((sum, l) => sum + l.length, 0),
                "m",
                2,
            ),
            ...jointLoads(arm).map((l) => num(l.torqueNm, "N·m", 1)),
        ]),
    );
}

export function armJointLists(arm: Arm) {
    return jointLoads(arm).map(({ torqueNm }, i) => ({
        name: jointName(i, arm.links.length),
        torqueNm,
        rows: lightestByBrand(torqueNm, ARM_USE_CASES).slice(0, PER_JOINT),
    }));
}

function jointSections(arm: Arm): string {
    return armJointLists(arm)
        .map(
            (j) =>
                `### ${j.name}: ${num(j.torqueNm, "N·m", 1)}\n\n${shortlistTable(j.rows)}`,
        )
        .join("\n\n");
}

const ARM_SERVOS = ACTUATORS.filter(
    (a) =>
        a.category === "smart_servo" &&
        partKind(a) === "joint" &&
        a.availability === "in_production" &&
        a.use_cases.includes("robot_arm"),
);

function servoTable(): string {
    const rows = ARM_SERVOS.flatMap((a) =>
        a.rated_torque_nm !== null && a.peak_torque_nm !== null
            ? [{ a, rated: a.rated_torque_nm, stall: a.peak_torque_nm }]
            : [],
    ).sort((x, y) => x.rated - y.rated);
    return mdTable(
        ["Servo", "Brand", "Stall or peak", "Rated", "Rated share", "Price"],
        rows.map(({ a, rated, stall }) => [
            mdLink(a.name, actuatorPath(a.id)),
            mdText(a.brand),
            num(stall, "N·m"),
            num(rated, "N·m"),
            `${Math.round((rated / stall) * 100)}%`,
            usd(a.price_usd),
        ]),
    );
}

function body(): string {
    const parts: Record<string, string> = {
        loads: loadsTable(),
        per_joint: String(PER_JOINT),
        desktop: DESKTOP.label.toLowerCase(),
        desktop_lists: jointSections(DESKTOP.arm),
        mobile: MOBILE.label.toLowerCase(),
        mobile_lists: jointSections(MOBILE.arm),
        servos: servoTable(),
        unrated: String(ARM_SERVOS.filter((a) => a.rated_torque_nm === null).length),
    };
    return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const value = parts[key];
        if (value === undefined) throw new Error(`Arm guide: no value for ${key}`);
        return value;
    });
}

const TITLE = "Best motor for a robot arm: servo, stepper or BLDC";
const DESCRIPTION =
    "Choose a robot arm motor: servo vs stepper vs BLDC joint, torque from payload and reach, and priced picks for the shoulder, elbow and wrist.";
const UPDATED = "2026-12-31";

export const ARM_GUIDE: Page = {
    path: ARM_GUIDE_PATH,
    kind: "static",
    title: TITLE,
    description: DESCRIPTION,
    ogType: "article",
    updatedAt: UPDATED,
    body,
    jsonLd: () => [
        {
            "@type": "TechArticle",
            "@id": `${absoluteUrl(ARM_GUIDE_PATH)}#article`,
            url: absoluteUrl(ARM_GUIDE_PATH),
            headline: template.split("\n")[0]?.replace(/^# /, "") ?? TITLE,
            description: DESCRIPTION,
            inLanguage: "en",
            author: { "@type": "Organization", name: "actuatorlist" },
            dateModified: UPDATED,
            mainEntityOfPage: absoluteUrl(ARM_GUIDE_PATH),
        },
        breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Engineering guides", path: "/guides" },
            { name: "Robot arm motors", path: ARM_GUIDE_PATH },
        ]),
    ],
};
