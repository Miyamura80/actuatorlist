import { readFileSync } from "node:fs";
import {
    ARM_TORQUE_PATH,
    PRESETS,
    armToQuery,
    jointLoads,
} from "@/engineering/arm-torque";
import { absoluteUrl } from "../../site";
import { actuatorPath } from "../catalog-md";
import { breadcrumbs } from "../jsonld";
import { mdLink, mdTable, mdText, num, usd } from "../md";
import type { Page } from "../page-types";
import { armGuideHtml } from "./arm-guide-html";
import { PER_JOINT, UNRATED_SERVOS, armJointLists, ratedServos } from "./arm-picks";
import { ARM_GUIDE_PATH } from "./shortlists";
import { shortlistTable } from "./shortlists-md";

// Motor selection guide for robot arms. Prose is Markdown; every load comes
// from the arm calculator and every part figure from the catalog.

const template = readFileSync(
    new URL("../content/robot-arm-motors.md", import.meta.url),
    "utf8",
).trim();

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

function jointSections(): string {
    return PRESETS.flatMap(({ label, arm }) =>
        armJointLists(arm).map((j) => {
            const head = `### ${label}: ${j.name.toLowerCase()}, ${num(j.torqueNm, "N·m", 1)}`;
            return j.rows.length
                ? `${head}\n\n${shortlistTable(j.rows)}`
                : `${head}\n\nNo complete joint in the catalog with a public price is rated for this load.`;
        }),
    ).join("\n\n");
}

function servoTable(): string {
    return mdTable(
        ["Servo", "Brand", "Stall or peak", "Rated", "Rated share", "Price"],
        ratedServos().map(({ a, rated, stall, share }) => [
            mdLink(a.name, actuatorPath(a.id)),
            mdText(a.brand),
            num(stall, "N·m"),
            num(rated, "N·m"),
            `${share}%`,
            usd(a.price_usd),
        ]),
    );
}

function body(): string {
    const parts: Record<string, string> = {
        loads: loadsTable(),
        per_joint: String(PER_JOINT),
        picks: jointSections(),
        servos: servoTable(),
        unrated: String(UNRATED_SERVOS),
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
    visual: () => armGuideHtml(body(), UNRATED_SERVOS),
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
