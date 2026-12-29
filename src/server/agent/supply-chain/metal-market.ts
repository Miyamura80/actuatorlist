import { formatValue, percent } from "@/supply-chain/format";
import { METALS_PATH } from "@/supply-chain/metals";
import {
    ADAMAS_MAGNET_CAGR,
    COBALT_VALUE_2024,
    DEMAND_VIEWS,
    MAGNET_APPLICATIONS,
    MAGNET_YEARS,
    MARKET_DISAGREEMENTS,
    MARKET_GAPS,
    MARKET_SIZE,
    METAL_MARKET_AS_OF,
    METAL_MARKET_PATH,
    METAL_USES,
    METAL_VALUE_2024,
    ND_BY_USE,
    ROBOT_NDPR,
    type TreemapSlice,
    UNSPLIT_METALS,
    USE_LABEL,
    VALUE_BASIS,
    magnetMetalValue2024,
} from "@/supply-chain/metals/demand";
import { getMetal } from "@/supply-chain/metals/elements";
import { DATA_LICENSE, SITE_URL, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdTable, mdText } from "../md";
import type { Page } from "../page-types";
import { type Footnotes, footnotes } from "./footnotes";

// Markdown twin of /metals/market: every figure behind its charts as tables.

const TITLE = "Magnet metal market";
const DESCRIPTION =
    "What the rare earth, cobalt and NdFeB magnet markets are worth in dollars and tonnes, projections to 2050 and what the metals and magnets go into, every figure cited.";

function size(fn: Footnotes): string {
    const s = MARKET_SIZE;
    return `## How big it is

- **Rare earths, all uses, 2024:** ${fn.value(s.reeValue)}, ${fn.value(s.reeVolume)} of element. Nd, Pr, Dy and Tb are ${fn.value(s.magnetValueShare)} of the value and ${fn.value(s.magnetVolumeShare)} of the weight. ${mdText(VALUE_BASIS)}
- **Rare earth magnets (NdFeB and SmCo), 2025:** ${fn.value(s.magnetValue)}.
- **NdFeB magnets, 2020:** ${fn.value(s.magnetVolume)} of magnet in products sold.
- **Cobalt, all uses:** ${fn.value(COBALT_VALUE_2024)} in 2024, our estimate. ${mdText(COBALT_VALUE_2024.note ?? "")} ${fn.value(s.cobaltVolume)} used in 2025.`;
}

function outlook(fn: Footnotes): string {
    const views = DEMAND_VIEWS.map((v) => {
        const rows = v.series.flatMap((s) =>
            s.points.map((p) => [
                s.label,
                String(p.year),
                p.kind,
                fn.value(p.value),
                `${mdText(s.scope)}${s.published ? ` Published ${s.published}.` : " Our estimate."}`,
            ]),
        );
        return `### ${v.title}

${mdTable(["Source", "Year", "Kind", "Value", "Scope"], rows)}${v.note ? `\n\n${mdText(v.note)}` : ""}`;
    });
    const robots = mdTable(
        ["Demand", "NdPr per year", "Basis"],
        ROBOT_NDPR.map((r) => [r.label, fn.value(r.value), r.basis]),
    );
    return `## Where demand is heading

Each line is one publisher and one scope; they are never averaged.

${views.join("\n\n")}

Adamas expects NdFeB demand to grow ${(ADAMAS_MAGNET_CAGR.value * 100).toFixed(1)}% a year from 2024 to 2040${fn.ref(ADAMAS_MAGNET_CAGR.sources)}, with robotics the largest single source of demand by 2040.

### What robots add

${robots}`;
}

function uses(fn: Footnotes): string {
    const metals = METAL_USES.flatMap((m) =>
        m.shares.map((s) => [
            getMetal(m.metal)?.name ?? m.metal,
            USE_LABEL[s.use],
            fn.value(s.share),
            `${m.basis}. ${mdText(s.share.note ?? "")}`.trim(),
        ]),
    );
    const total = (y: (typeof MAGNET_YEARS)[number]) =>
        MAGNET_APPLICATIONS.reduce((t, a) => t + a.tonnes[y].value, 0);
    const magnets = MAGNET_APPLICATIONS.map((a) => [
        a.label,
        a.type,
        ...MAGNET_YEARS.map(
            (y) =>
                `${formatValue(a.tonnes[y].value, "t")} (${percent(a.tonnes[y].value / total(y))})${fn.ref(a.tonnes[y].sources)}`,
        ),
    ]);
    return `## What it goes into

### The metals

${mdTable(["Metal", "Use", "Share", "Basis"], metals)}

${UNSPLIT_METALS.map((u) => `${mdText(u.text)}${fn.ref(u.sources)}`).join("\n")}

### NdFeB magnets

US Department of Energy, published February 2022. 2030 and 2050 are its high-growth case.

${mdTable(["Use", "Type", "2020", "2030 projected", "2050 projected"], magnets)}`;
}

function slices(fn: Footnotes, list: readonly TreemapSlice[]): string[][] {
    return list.map((s) => [s.label, fn.value(s.value), mdText(s.value.note ?? "")]);
}

export function metalMarketBody(): string {
    const fn = footnotes();
    return `# ${TITLE}

${DESCRIPTION} As of ${METAL_MARKET_AS_OF}. Interactive version: ${absoluteUrl(METAL_MARKET_PATH)}. Who makes the metals and how prices move: ${absoluteUrl(METALS_PATH)}.

"~" marks a publisher's estimate; "model" marks our own arithmetic, shown beside it.

${size(fn)}

${outlook(fn)}

${uses(fn)}

## Who takes the most

### What a year of each metal is worth, 2024

Our estimate, tonnes times average price. The four magnet rare earths add up to ${formatValue(magnetMetalValue2024(), "USD")}. ${mdText(VALUE_BASIS)}

${mdTable(["Metal", "Value", "Arithmetic"], slices(fn, METAL_VALUE_2024))}

### Neodymium demand by use, 2020 to 2050 summed

${mdTable(["Use", "Share", "Note"], slices(fn, ND_BY_USE))}

## Where sources disagree

${MARKET_DISAGREEMENTS.map((d) => `- **${d.title}:** ${mdText(d.text)}${fn.ref(d.sources)}`).join("\n")}

## What is missing

${MARKET_GAPS.map((g) => `- ${mdText(g)}`).join("\n")}

${fn.section()}`;
}

export const METAL_MARKET_PAGE: Page = {
    path: METAL_MARKET_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: metalMarketBody,
    jsonLd: () => [
        ld.webPage("WebPage", METAL_MARKET_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Magnet metals", path: METALS_PATH },
            { name: "Market", path: METAL_MARKET_PATH },
        ]),
        {
            "@type": "Dataset",
            "@id": `${SITE_URL}${METAL_MARKET_PATH}#demand`,
            name: "Magnet metal and magnet demand, projections and end uses",
            description: DESCRIPTION,
            url: absoluteUrl(METAL_MARKET_PATH),
            isAccessibleForFree: true,
            license: DATA_LICENSE.url,
            creditText: DATA_LICENSE.credit,
            temporalCoverage: "2020/2050",
            distribution: [
                {
                    "@type": "DataDownload",
                    encodingFormat: "text/markdown",
                    contentUrl: absoluteUrl(`${METAL_MARKET_PATH}.md`),
                },
            ],
        },
    ],
};
