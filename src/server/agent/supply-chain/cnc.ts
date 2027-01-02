import { countryName } from "@/country-flag";
import { formatUsd, roughUsd } from "@/market/format";
import {
    CNC_AS_OF,
    CNC_LEDE,
    CNC_MAKERS,
    CNC_PATH,
    CNC_READ_NOTE,
    CNC_TITLE,
    type CncSourceId,
    DEMAND,
    type DemandSeries,
    NC_SHARE,
    RATE_NOTE,
    SOURCES,
    changeText,
    cncRevenue,
    cncUsd,
    nativeText,
    pointUsd,
    publishedText,
    revenueUsd,
    shareText,
    sourceNumber,
} from "@/supply-chain/cnc";
import { DATA_LICENSE, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdLink, mdTable } from "../md";
import type { Page } from "../page-types";

// Markdown twin of /sc/cnc: every chart point and every maker, with sources.

const TITLE = "CNC machine demand and makers";
const DESCRIPTION =
    "CNC machine tool demand by year, the main makers, and the share of each maker's revenue that comes from CNC machines.";

const refs = (ids: readonly CncSourceId[]) =>
    ids.map((id) => `[${sourceNumber(id)}]`).join("");

const demandTable = (s: DemandSeries) =>
    `### ${s.title}\n\n${mdTable(
        ["Year", "US$", "As published", "Change", "Source"],
        s.points.map((p) => [
            p.months ? `${p.year} (${p.months})` : String(p.year),
            formatUsd(pointUsd(s, p)),
            publishedText(s, p) ?? "in US$",
            changeText(s, p) ?? "",
            refs(p.sources),
        ]),
    )}\n\n${s.note}`;

function money(
    usd: number | null,
    billions: number | null,
    currency: Parameters<typeof nativeText>[1],
): string {
    if (usd === null || billions === null) return "not published";
    return currency === "USD"
        ? nativeText(billions, currency)
        : `${roughUsd(usd)} (${nativeText(billions, currency)})`;
}

const makersTable = () =>
    mdTable(
        [
            "Maker",
            "Country",
            "CNC revenue",
            "Total revenue",
            "CNC share",
            "What counts as CNC",
            "Year to",
            "Source",
        ],
        CNC_MAKERS.map((m) => [
            m.name,
            countryName(m.country),
            money(cncUsd(m), cncRevenue(m), m.currency),
            money(revenueUsd(m), m.revenue, m.currency),
            shareText(m),
            m.counts,
            m.year,
            refs(m.sources),
        ]),
    );

const cncBody = () => `# ${TITLE}

${CNC_LEDE} As of ${CNC_AS_OF}. Interactive page: ${absoluteUrl(CNC_PATH)}.

## Demand by year

Both series count all machine tools. By value, ${(NC_SHARE.value * 100).toFixed(1)}% of Japan's output in 2024 was CNC${refs(NC_SHARE.sources)}. ${RATE_NOTE}

${DEMAND.map(demandTable).join("\n\n")}

## Main makers and their CNC share

"~100%" means machine tools are the whole business, service and parts included, with no split reported. "≤" means the segment also holds other products, so the share is the most it can be.

${makersTable()}

## Sources

${CNC_READ_NOTE}

${Object.values(SOURCES)
    .map((s, i) => `${i + 1}. ${s.publisher}: ${mdLink(s.title, s.url)} (${s.asOf})`)
    .join("\n")}
`;

export const CNC_PAGE: Page = {
    path: CNC_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: cncBody,
    jsonLd: () => [
        ld.webPage("WebPage", CNC_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Actuator supply chain", path: "/sc" },
            { name: CNC_TITLE, path: CNC_PATH },
        ]),
        {
            "@type": "Dataset",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl(CNC_PATH),
            isAccessibleForFree: true,
            license: DATA_LICENSE.url,
            dateModified: CNC_AS_OF,
            variableMeasured: [
                "Machine tool demand by year (US$)",
                "Share of company revenue from CNC machines",
            ],
            distribution: [
                {
                    "@type": "DataDownload",
                    encodingFormat: "text/markdown",
                    contentUrl: absoluteUrl(`${CNC_PATH}.md`),
                },
            ],
        },
    ],
};
