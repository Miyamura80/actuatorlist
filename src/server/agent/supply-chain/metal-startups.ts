import { countryFlag, countryName } from "@/country-flag";
import { formatValue } from "@/supply-chain/format";
import { METALS_AS_OF, METALS_PATH, companyPageHref } from "@/supply-chain/metals";
import {
    METAL_STARTUPS,
    METAL_STARTUPS_PATH,
    METAL_STARTUP_SEGMENTS,
    type MetalStartup,
    raisedText,
    startupRaised,
} from "@/supply-chain/metals/startups";
import { getCompany } from "@/supply-chain/registry";
import { absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdLink, mdTable, mdText } from "../md";
import type { Page } from "../page-types";
import { type Footnotes, footnotes } from "./footnotes";

// Markdown twin of /metals/startups: the figures the treemap sizes by, each
// round with its source.

const TITLE = "Magnet metal startups";
const DESCRIPTION =
    "Startups refining, recycling and pressing the rare earths and cobalt behind actuator magnets, compared by money raised.";

const ranked = () =>
    [...METAL_STARTUPS].sort((a, b) => startupRaised(b) - startupRaised(a));

function name(s: MetalStartup): string {
    const company = s.companyId ? getCompany(s.companyId) : undefined;
    const page = company ? companyPageHref(company) : undefined;
    if (page) return mdLink(s.name, absoluteUrl(page));
    return s.url ? mdLink(s.name, s.url) : mdText(s.name);
}

function rounds(fn: Footnotes, s: MetalStartup): string {
    return s.rounds
        .map(
            (r) =>
                `${r.amount.confidence === "estimated" ? "~" : ""}${formatValue(r.amount.value, "USD")}${fn.ref(r.amount.sources)} ${mdText(r.label)} (${r.amount.asOf}${r.lead ? `, ${mdText(r.lead)}` : ""})`,
        )
        .join("; ");
}

export function metalStartupsBody(): string {
    const fn = footnotes();
    const list = ranked();
    const rows = list.map((s) => [
        name(s),
        s.x ? mdLink(`@${s.x}`, `https://x.com/${s.x}`) : "Not found",
        `${countryFlag(s.country)} ${countryName(s.country)}`,
        METAL_STARTUP_SEGMENTS[s.segment].label,
        raisedText(s),
        rounds(fn, s),
    ]);
    const notes = list
        .map(
            (s) =>
                `- **${mdText(s.name)}:** ${mdText(s.note)}${s.status ? ` ${mdText(s.status.value)}${fn.ref(s.status.sources)}` : ""}`,
        )
        .join("\n");
    return `# ${TITLE}

${DESCRIPTION} As of ${METALS_AS_OF}. Interactive version: ${absoluteUrl(METAL_STARTUPS_PATH)}. The whole chain: ${absoluteUrl(METALS_PATH)}.

Equity and grants count; loans and offtake deals do not. A + means some rounds are undisclosed, so the total is a floor; ~ marks a currency conversion.

${mdTable(["Company", "X", "Country", "Stage", "Raised", "Rounds"], rows)}

## Stages

${Object.values(METAL_STARTUP_SEGMENTS)
    .map((g) => `- **${g.label}:** ${g.blurb}.`)
    .join("\n")}

## What each makes

${notes}

Actuator and motor makers: ${absoluteUrl("/startups")}.

${fn.section()}`;
}

export const METAL_STARTUPS_PAGE: Page = {
    path: METAL_STARTUPS_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: metalStartupsBody,
    jsonLd: () => [
        ld.webPage("WebPage", METAL_STARTUPS_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Magnet metals", path: METALS_PATH },
            { name: "Startups", path: METAL_STARTUPS_PATH },
        ]),
    ],
};
