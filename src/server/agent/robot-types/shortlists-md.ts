import type { Actuator } from "@/catalog";
import { fieldCaveat } from "@/catalog/evidence";
import { actuatorLabel, actuatorPath } from "../catalog-md";
import { bullets, mdLink, mdTable, mdText, num, usd } from "../md";
import {
    INCOMPLETE_PARTS,
    ROBOT_SHORTLISTS,
    type RobotShortlist,
    SHORTLIST_RULE,
} from "./shortlists";

// The /actuators shortlists as Markdown, for the .md twin and the guides.

function caveats(rows: readonly Actuator[]): string {
    const notes = rows.flatMap((a) =>
        (["rated_torque_nm", "weight_g"] as const).flatMap((field) => {
            const caveat = fieldCaveat(a, field);
            return caveat ? [`${actuatorLabel(a)}: ${caveat}`] : [];
        }),
    );
    return notes.length ? `\n\n${bullets(notes)}` : "";
}

export function shortlistTable(rows: readonly Actuator[]): string {
    const table = mdTable(
        ["Actuator", "Brand", "Rated torque", "Mass", "Price", "Reduction"],
        rows.map((a) => [
            mdLink(a.name, actuatorPath(a.id)),
            mdText(a.brand),
            num(a.rated_torque_nm, "N·m"),
            num(a.weight_g, "g", 0),
            usd(a.price_usd),
            a.gear_ratio ?? "n/a",
        ]),
    );
    return `${table}${caveats(rows)}`;
}

function section(list: RobotShortlist): string {
    const { type } = list;
    const rule = type.extraRule ? ` Also limited to a ${type.extraRule.text}.` : "";
    return `### ${type.title}: ${num(type.torqueNm, "N·m")} rated or more\n\nLoad: ${type.load}. ${type.basis}${rule} [${type.more.label}](${type.more.path}).\n\n${shortlistTable(list.rows)}`;
}

export function robotShortlistsSection(): string {
    const incomplete = INCOMPLETE_PARTS.map(
        (k) =>
            `**${k.label}** need ${k.needs}: ${k.parts.map((a) => mdLink(a.name, actuatorPath(a.id))).join(", ")}.`,
    );
    return [
        `## Shortlists by robot type\n\n${SHORTLIST_RULE}`,
        ...ROBOT_SHORTLISTS.filter((l) => l.rows.length > 0).map(section),
        `### Parts that are not complete joints\n\n${bullets(incomplete)}`,
    ].join("\n\n");
}
