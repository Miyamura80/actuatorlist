import { countryFlag, countryName } from "@/country-flag";
import { finePercent, percent } from "@/supply-chain/format";
import { METALS_AS_OF, METALS_PATH, companyPageHref } from "@/supply-chain/metals";
import {
    leaderAmountText,
    regionLeaders,
    stageCompanies,
} from "@/supply-chain/metals/region-leaders";
import {
    regionMapFrame,
    regionMapLabel,
    regionPins,
    regionShade,
} from "@/supply-chain/metals/region-map";
import {
    METAL_REGIONS,
    type MetalRegion,
    REGION_METALS,
    type RegionShare,
    metalRegionPath,
    regionMeasures,
    regionReserves,
    regionShare,
    regionSites,
} from "@/supply-chain/metals/regions";
import type { ReserveCommodity } from "@/supply-chain/metals/reserves";
import { METAL_STAGES, type MetalStage } from "@/supply-chain/metals/stage-shares";
import { MEASURE_STATUS_LABEL, MEASURE_TYPE_LABEL } from "@/supply-chain/policy";
import { getCompany } from "@/supply-chain/registry";
import { STAGE_LABEL } from "@/supply-chain/stages";
import { absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdTable, mdText } from "../md";
import type { Page } from "../page-types";
import { type Footnotes, footnotes } from "./footnotes";
import { regionMapSvg } from "./map-svg";

// Markdown twins of /metals/<region>: one region's share of each stage, its
// mine output and reserves, the companies and plants there, and its policy.

const PARENT = "Magnet metals";

export const regionTitle = (r: MetalRegion) => `${PARENT}: ${r.name}`;

export function regionDescription(r: MetalRegion): string {
    return `Where ${r.name} stands in the rare earth and cobalt chain behind actuator magnets: share of world supply, mine output and reserves, the companies and plants there, and its policy.`;
}

const country = (code: string) => `${countryFlag(code)} ${countryName(code)}`;

function shareCell(fn: Footnotes, s: RegionShare): string {
    if (s.kind === "gap") return `no country split${fn.ref(s.sources)}`;
    if (s.kind === "unnamed")
        return `not named; unnamed countries hold ${percent(s.other)}${fn.ref(s.sources)}`;
    if (s.kind === "unknown")
        return `unknown; output possible but not estimated${fn.ref(s.sources)}, ${s.asOf}`;
    if (s.kind === "unlisted") return `none listed${fn.ref(s.sources)}, ${s.asOf}`;
    return `${s.estimated ? "~" : ""}${finePercent(s.share)}${fn.ref(s.sources)}, ${s.asOf}`;
}

function shares(fn: Footnotes, r: MetalRegion): string {
    const rows = METAL_STAGES.map((stage) => [
        STAGE_LABEL[stage],
        ...REGION_METALS.map((m) => shareCell(fn, regionShare(r, m.id, stage))),
    ]);
    return `## Share of world supply

Public sources split most stages only into China and the rest, so a region outside China is often not named. For cobalt, separation means refining.

${mdTable(["Stage", ...REGION_METALS.map((m) => m.label)], rows)}`;
}

function reserveTable(
    fn: Footnotes,
    r: MetalRegion,
    commodity: ReserveCommodity,
    label: string,
): string {
    const rows = regionReserves(r, commodity);
    if (rows.length === 0)
        return `### ${label}\n\nUSGS lists no mine production or reserves here.`;
    return `### ${label}

${mdTable(
    ["Country", "Mine production 2025", "Reserves"],
    rows.map((row) => [
        country(row.country),
        fn.value(row.production2025),
        row.reserves ? fn.value(row.reserves) : "NA",
    ]),
)}`;
}

function companyLink(id: string): string {
    const c = getCompany(id);
    if (!c) return id;
    const href = companyPageHref(c);
    const name = mdText(c.name);
    return `${href ? `[${name}](${absoluteUrl(href)})` : name} ${countryFlag(c.hqCountry)}`;
}

function leaderLine(fn: Footnotes, r: MetalRegion, stage: MetalStage): string {
    const l = regionLeaders(r, stage);
    if (l.kind === "single") return "  - Only tracked company here.";
    if (l.kind === "none") return l.tracked > 1 ? "  - No company figures yet." : "";
    const of = l.ranked
        ? l.of === "region"
            ? `, share of ${r.name}`
            : ", share of those listed"
        : "";
    const est = l.of === "region" && l.total?.confidence === "estimated" ? "~" : "";
    const rows = l.rows
        .map((row) => {
            const amount = `${leaderAmountText(row.amount)}${fn.ref(row.amount.sources)}`;
            return l.ranked
                ? `${companyLink(row.companyId)} ${est}${percent(row.share)} (${amount})`
                : `${companyLink(row.companyId)} ${amount}`;
        })
        .join("; ");
    const total = l.total
        ? ` ${r.name} total: ${est}${leaderAmountText(l.total)}${fn.ref(l.total.sources)}.`
        : "";
    return `  - ${l.basis}${of}: ${rows}.${total}${l.note ? ` ${l.note}` : ""}`;
}

function companies(fn: Footnotes, r: MetalRegion): string {
    const lines = METAL_STAGES.map((stage) => {
        const cs = stageCompanies(r, stage);
        const lead = leaderLine(fn, r, stage);
        const head = `- **${STAGE_LABEL[stage]}** (${cs.length}): ${cs.length ? cs.map((c) => companyLink(c.id)).join(", ") : "none tracked"}`;
        return lead ? `${head}\n${lead}` : head;
    });
    return `## Who leads, by stage

Rare earth companies headquartered in ${r.name} or running a plant there at that stage, with each one's share where a source gives company figures. Rare-earth-free magnet makers are left out.

${lines.join("\n")}`;
}

function sites(fn: Footnotes, r: MetalRegion): string {
    const list = regionSites(r);
    if (list.length === 0) return "## Mines and plants\n\nNone tracked yet.";
    const rows = list.map((s) => [
        `${mdText(s.name)}${fn.ref(s.sources)}`,
        companyLink(s.companyId),
        `${country(s.country)}${s.admin1 ? `, ${mdText(s.admin1)}` : ""}`,
        s.stages
            .filter((st) => (METAL_STAGES as readonly string[]).includes(st))
            .map((st) => STAGE_LABEL[st])
            .join(", "),
        s.makes?.map(mdText).join(", ") ?? "",
        s.status ?? "",
    ]);
    return `## Mines and plants

${mdTable(["Site", "Company", "Where", "Stage", "Makes", "Status"], rows)}`;
}

function policy(r: MetalRegion): string {
    const ms = regionMeasures(r);
    if (ms.length === 0) return "## Policy\n\nNo measures tracked yet.";
    return `## Policy

${ms
    .map(
        (m) =>
            `- [${mdText(m.title)}](${absoluteUrl(`/policy#measure=${m.id}`)}): ${MEASURE_TYPE_LABEL[m.type].toLowerCase()}, ${MEASURE_STATUS_LABEL[m.status].toLowerCase()}`,
    )
    .join("\n")}`;
}

function others(r: MetalRegion): string {
    return METAL_REGIONS.filter((o) => o.slug !== r.slug)
        .map((o) => `${o.emoji} [${o.name}](${absoluteUrl(metalRegionPath(o.slug))})`)
        .join(", ");
}

export function metalRegionBody(r: MetalRegion): string {
    const fn = footnotes();
    const path = metalRegionPath(r.slug);
    const countryPage = r.countryPage
        ? ` Whole supply chain, gears to robots: ${absoluteUrl(r.countryPage)}.`
        : "";
    return `# ${regionTitle(r)}

${regionDescription(r)} As of ${METALS_AS_OF}. Interactive version: ${absoluteUrl(path)}. All metals and countries: ${absoluteUrl(METALS_PATH)}.${countryPage}
${r.scope ? `\n${r.scope}\n` : ""}
${shares(fn, r)}

## Mine production and reserves

${reserveTable(fn, r, "ree", "Rare earths (t REO)")}

${reserveTable(fn, r, "co", "Cobalt (t Co content)")}

${companies(fn, r)}

${sites(fn, r)}

${policy(r)}

## Other regions

${others(r)}

${fn.section()}`;
}

export const METAL_REGION_PAGES: Page[] = METAL_REGIONS.map((r) => {
    const path = metalRegionPath(r.slug);
    return {
        path,
        kind: "spa",
        title: regionTitle(r),
        description: regionDescription(r),
        body: () => metalRegionBody(r),
        prerender: () =>
            regionMapSvg({
                label: regionMapLabel(r),
                frame: regionMapFrame(r),
                shade: regionShade(r),
                pins: regionPins(r),
            }),
        jsonLd: () => [
            ld.webPage("WebPage", path, regionTitle(r)),
            ld.breadcrumbs([
                { name: "Home", path: "/" },
                { name: PARENT, path: METALS_PATH },
                { name: r.name, path },
            ]),
        ],
    };
});
