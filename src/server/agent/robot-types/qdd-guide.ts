import { readFileSync } from "node:fs";
import { ACTUATORS, type Actuator, getActuator } from "@/catalog";
import { absoluteUrl } from "../../site";
import { actuatorPath, actuatorTable } from "../catalog-md";
import { markdownToHtml } from "../html/body";
import { esc } from "../html/head";
import { breadcrumbs } from "../jsonld";
import { humanize, mdLink, mdTable, num, usd } from "../md";
import type { Page } from "../page-types";
import { RATED_SPEED_RPM } from "../rated-speeds";
import {
    LEG_KNEE_NM,
    LEG_WORKING,
    QDD_GUIDE_PATH,
    QDD_MAX_RATIO,
    ROBOT_SHORTLISTS,
} from "./shortlists";
import { shortlistTable } from "./shortlists-md";

// QDD actuator comparison for quadruped legs. Prose is Markdown; every figure
// in the tables comes from the catalog, so HTML and the .md twin agree with it.

const template = readFileSync(
    new URL("../content/qdd-actuators.md", import.meta.url),
    "utf8",
).trim();

// What the reviewed sources say about how a rating was reached. "Unknown" is
// our finding about those sources, not a claim about the part.
const COMPARED = [
    {
        id: "xiaomi-cybergear",
        // From the manual cited in the AK80-9 vs CyberGear review; the
        // catalog notes do not record it.
        ratedRpm: 240,
        ratedCooling: "Unknown mount; 25 °C room",
        peakTime: "28 s at 12 N·m and 24 rpm, to a 120 °C winding",
    },
    {
        id: "cubemars-ak80-9",
        ratedRpm: RATED_SPEED_RPM["cubemars-ak80-9"],
        ratedCooling: "Unknown",
        peakTime: "Unknown",
    },
    {
        id: "steadywin-gim8108-8",
        ratedRpm: RATED_SPEED_RPM["steadywin-gim8108-8"],
        ratedCooling: "Unknown",
        peakTime: "Unknown",
    },
] as const;

function compared(): Actuator[] {
    return COMPARED.map(({ id }) => {
        const a = getActuator(id);
        if (!a) throw new Error(`QDD guide: unknown actuator ${id}`);
        return a;
    });
}

function comparisonTable(): string {
    const parts = compared();
    const row = (label: string, value: (a: Actuator) => string) => [
        label,
        ...parts.map(value),
    ];
    return mdTable(
        ["", ...parts.map((a) => mdLink(a.name, actuatorPath(a.id)))],
        [
            row("Rated torque", (a) => num(a.rated_torque_nm, "N·m")),
            row("Peak torque", (a) => num(a.peak_torque_nm, "N·m")),
            row("Mass", (a) => num(a.weight_g, "g", 0)),
            row("Price", (a) => usd(a.price_usd)),
            ["Speed at rated torque", ...COMPARED.map((c) => num(c.ratedRpm, "rpm"))],
            row("Max speed", (a) => num(a.max_speed_rpm, "rpm", 0)),
            row("Reduction", (a) => a.gear_ratio ?? "n/a"),
            row("Supply", (a) => (a.voltage_v === null ? "n/a" : `${a.voltage_v} V`)),
            row("Bus", (a) => a.comm?.join(", ") || "n/a"),
            row("Status", (a) =>
                a.availability === "eol"
                    ? "end of life"
                    : humanize(a.availability ?? "unknown"),
            ),
        ],
    );
}

function conditionsTable(): string {
    const parts = compared();
    return mdTable(
        ["Actuator", "Cooling behind the rated torque", "Time at peak torque"],
        COMPARED.map((c, i) => [parts[i]?.name ?? c.id, c.ratedCooling, c.peakTime]),
    );
}

function body(): string {
    const legs = ROBOT_SHORTLISTS.find((l) => l.type.id === "quadruped");
    if (!legs) throw new Error("QDD guide: no quadruped shortlist");
    const parts: Record<string, string> = {
        max_ratio: String(QDD_MAX_RATIO),
        comparison: comparisonTable(),
        conditions: conditionsTable(),
        load: String(LEG_KNEE_NM),
        working: LEG_WORKING,
        shortlist: shortlistTable(legs.rows),
        all: actuatorTable(
            ACTUATORS.filter((a) => a.category === "qdd_proprioceptive").sort((a, b) =>
                a.name.localeCompare(b.name),
            ),
        ),
    };
    return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const value = parts[key];
        if (value === undefined) throw new Error(`QDD guide: no value for ${key}`);
        return value;
    });
}

// The HTML shows each compared part's photo above its column.
function visual(): string {
    let html = markdownToHtml(body());
    for (const a of compared()) {
        if (!a.image_url) continue;
        const href = actuatorPath(a.id);
        html = html.replace(
            `<th><a href="${href}">`,
            `<th><a href="${href}"><img class="ga-col-photo" src="${esc(a.image_url)}" alt="${esc(`${a.brand} ${a.name}`)}" width="120" height="120">`,
        );
    }
    return html;
}

const TITLE = "QDD actuator comparison for quadruped legs";
const DESCRIPTION =
    "Compare QDD (quasi direct drive) actuators for robot legs: CyberGear, AK80-9 V3.0 and GIM8108-8 by rated torque, mass, price, 24 V supply and CAN.";
const UPDATED = "2026-12-30";

export const QDD_GUIDE: Page = {
    path: QDD_GUIDE_PATH,
    kind: "static",
    title: TITLE,
    description: DESCRIPTION,
    ogType: "article",
    updatedAt: UPDATED,
    body,
    visual,
    jsonLd: () => [
        {
            "@type": "TechArticle",
            "@id": `${absoluteUrl(QDD_GUIDE_PATH)}#article`,
            url: absoluteUrl(QDD_GUIDE_PATH),
            headline: template.split("\n")[0]?.replace(/^# /, "") ?? TITLE,
            description: DESCRIPTION,
            inLanguage: "en",
            author: { "@type": "Organization", name: "actuatorlist" },
            dateModified: UPDATED,
            mainEntityOfPage: absoluteUrl(QDD_GUIDE_PATH),
        },
        breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Engineering guides", path: "/guides" },
            { name: "QDD actuators", path: QDD_GUIDE_PATH },
        ]),
    ],
};
