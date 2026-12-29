import {
    FLOW_GAPS,
    FLOW_VIEWS,
    type FlowView,
    MARKET_AS_OF,
    MARKET_CHARTS,
    MARKET_PATH,
    MARKET_SCOPES,
    MARKET_SPLITS,
    type MarketChart,
    SOURCES,
    exactCount,
    exactUsd,
    formatCount,
    formatUsd,
    jointFlows,
    jointLabel,
    jointTotal,
    jointsPerRobot,
    robotLabel,
    sourceNumber,
} from "@/market";
import { DATA_LICENSE, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { toAbsolute } from "../jsonld";
import { bullets, mdLink, mdTable, mdText } from "../md";
import type { Page } from "../page-types";

// Markdown twin and JSON-LD of /market.

const TITLE = "Robot actuator market size and forecasts";

const refs = (ids: readonly string[]) =>
    ids.map((id) => `[${sourceNumber(id)}]`).join(" ");

function chartSection(c: MarketChart): string {
    const [short, exact] =
        c.unit === "USD" ? [formatUsd, exactUsd] : [formatCount, exactCount];
    const rows = c.series.flatMap((s) => {
        // Published figures keep every digit; ours are not that precise.
        const fmt = s.own ? short : exact;
        return s.points.map((p) => [
            mdText(s.label),
            String(p.year),
            fmt(p.value),
            p.low !== undefined && p.high !== undefined
                ? `${fmt(p.low)} to ${fmt(p.high)}`
                : "",
            s.own ? "our estimate" : p.kind,
            mdText(s.scope),
            refs(s.sources),
            mdText(p.note ?? ""),
        ]);
    });
    return [
        `### ${mdText(c.title)}`,
        mdText(c.note),
        mdTable(
            [
                "Publisher",
                "Year",
                "Value",
                "Range",
                "Kind",
                "Counts",
                "Sources",
                "Note",
            ],
            rows,
        ),
    ].join("\n\n");
}

function flowSection(v: FlowView): string {
    return [
        `### ${mdText(v.title)} (our estimate)`,
        `${exactCount(jointTotal(v))} joints in total.`,
        mdTable(
            ["Robot", "Units", "Joints each", "Joints", "Basis", "Sources"],
            v.inputs.map((i) => [
                robotLabel(i.robot),
                i.units.toLocaleString("en-US"),
                String(Number(jointsPerRobot(i).toFixed(1))),
                exactCount(jointTotal(v, i.robot)),
                mdText(`${i.unitsNote} ${i.jointsNote}`),
                refs(i.sources),
            ]),
        ),
        mdTable(
            ["Drive", "Goes into", "Joints"],
            jointFlows(v).map((f) => [
                mdText(jointLabel(f.joint)),
                robotLabel(f.robot),
                exactCount(f.joints),
            ]),
        ),
    ].join("\n\n");
}

export function marketBody(): string {
    const scopes = mdTable(
        ["Market", "Year", "Size", "Counts", "Sources"],
        MARKET_SCOPES.map((s) => [
            mdText(s.label),
            String(s.year),
            exactUsd(s.value),
            mdText(s.counts),
            refs(s.sources),
        ]),
    );
    const splits = MARKET_SPLITS.map((s) =>
        [
            `### ${mdText(s.title)}`,
            `${mdText(s.note)} Sources: ${refs(s.sources)}`,
            mdTable(
                ["Group", "Part", s.unit === "joints" ? "Joints" : "Robots"],
                s.tiles.map((t) => [
                    mdText(t.group),
                    mdText(t.label),
                    exactCount(t.value),
                ]),
            ),
        ].join("\n\n"),
    );
    const sources = Object.values(SOURCES)
        .map(
            (s, i) =>
                `${i + 1}. ${mdText(s.publisher)}: ${mdLink(s.title, toAbsolute(s.url))} (${s.asOf}, ${s.confidence} confidence, ${s.reuse})`,
        )
        .join("\n");
    return [
        `# ${TITLE}`,
        `Published sizes and forecasts for robot actuators, and our estimate of which robots they go into. As of ${MARKET_AS_OF}. Same data as JSON: ${mdLink("/api/v1/market", absoluteUrl("/api/v1/market"))}, or MCP get_market.`,
        "## How big it is",
        "Different publishers, years and definitions. The sizes do not add up or nest exactly.",
        scopes,
        "## Where it is heading",
        ...MARKET_CHARTS.map(chartSection),
        "## Which robots they go into",
        "Our estimate: robots shipped times joints per robot. No publisher splits this.",
        ...FLOW_VIEWS.map(flowSection),
        "Left out:",
        bullets(FLOW_GAPS.map(mdText)),
        "## Where the demand sits",
        ...splits,
        "## Sources",
        sources,
        `Related: ${mdLink("Magnet metal market", absoluteUrl("/metals/market"))}, ${mdLink("Bill of materials", absoluteUrl("/bom"))}, ${mdLink("Humanoid joint map", absoluteUrl("/humanoids"))}, ${mdLink("Price history", absoluteUrl("/prices"))}, ${mdLink("Trends", absoluteUrl("/trends"))}.`,
    ].join("\n\n");
}

function marketDataset(): Record<string, unknown> {
    const years = MARKET_CHARTS.flatMap((c) =>
        c.series.flatMap((s) => s.points.map((p) => p.year)),
    );
    return {
        "@type": "Dataset",
        name: "actuatorlist robot actuator market: sizes, forecasts and demand by robot type",
        description:
            "Published actuator and robot market figures per publisher, with our estimate of robot joints shipped by drive and robot type.",
        url: absoluteUrl(MARKET_PATH),
        license: DATA_LICENSE.url,
        creditText: DATA_LICENSE.credit,
        isAccessibleForFree: true,
        temporalCoverage: `${Math.min(...years)}/${Math.max(...years)}`,
        variableMeasured: MARKET_CHARTS.map((c) => `${c.title} (${c.unit})`),
        distribution: [
            {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: absoluteUrl("/api/v1/market"),
            },
        ],
    };
}

export const MARKET_PAGE: Page = {
    path: MARKET_PATH,
    kind: "spa",
    title: TITLE,
    description:
        "How big the robot actuator market is, what forecasters expect to 2035, and which robots the joints go into. Humanoid, industrial and cobot demand, every figure cited.",
    body: marketBody,
    jsonLd: () => [
        ld.webPage("CollectionPage", MARKET_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: TITLE, path: MARKET_PATH },
        ]),
        marketDataset(),
    ],
};
