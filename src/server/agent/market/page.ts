import {
    AI_ARMS_NOTE,
    AI_ROBOTICS_DEFINITION,
    AI_ROBOTS,
    AI_SIZE_NOTE,
    ARM_PRICE_NOTE,
    ARM_RACE,
    ARM_RANGE_NOTE,
    ARM_SHARE_NOTE,
    type ArmMetric,
    BOTTOM_UP_FORMULA,
    CONTEXT_NOTE,
    COUNTS_2025,
    CROSS_CHECK,
    FACTORY,
    FACTORY_JOINTS_EACH,
    FACTORY_PRICE,
    FLOW_GAPS,
    FLOW_VIEWS,
    type FlowView,
    GROWTH_NOTE,
    HUMANOID_DESIGNS,
    HUMANOID_GROWTH,
    HUMANOID_JOINTS,
    HUMANOID_POINTS,
    MARKET_AS_OF,
    MARKET_CHARTS,
    MARKET_PATH,
    MARKET_SCOPES,
    MARKET_SPLITS,
    type MarketChart,
    OVERTAKE,
    PRICE_CHECK,
    QUADRUPED_YEAR_ON_YEAR,
    RV_NOTE,
    SIZE_CHECK,
    SOURCES,
    armRange,
    armShareNeeded,
    armsAhead,
    armsTotal,
    bottomUp,
    dollarTotal,
    exactCount,
    exactUsd,
    formatCount,
    formatTimes,
    formatUsd,
    humanoidTotal,
    jointFlows,
    jointLabel,
    jointTotal,
    jointUsd,
    jointsPerRobot,
    robotLabel,
    roughUsd,
    scopedLabel,
    sourceNumber,
    unpricedRobots,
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
            s.own ? `our estimate, ${p.kind}` : p.kind,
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

const usdText = (v: number | null) => (v === null ? "not priced" : roughUsd(v));
const roundCount = (v: number) => formatCount(Number(v.toPrecision(2)));

function flowSection(v: FlowView): string {
    const left = unpricedRobots(v).map((r) => robotLabel(r).toLowerCase());
    const gap = left.length ? ` The dollars leave out ${left.join(" and ")}.` : "";
    return [
        `### ${mdText(v.title)} (our estimate, ${v.projected ? "projected" : "already happened"})`,
        `About ${usdText(dollarTotal(v))} of joints, ${exactCount(jointTotal(v))} joints in total.${gap}`,
        mdTable(
            [
                "Robot",
                "Units",
                "Joints each",
                "Joints",
                "Per joint",
                "Dollars",
                "Basis",
                "Sources",
            ],
            v.inputs.map((i) => [
                robotLabel(i.robot),
                i.units.toLocaleString("en-US"),
                String(Number(jointsPerRobot(i).toFixed(1))),
                exactCount(jointTotal(v, i.robot)),
                i.price.usd === null ? "not priced" : jointUsd(i.price.usd),
                usdText(dollarTotal(v, i.robot)),
                mdText(`${i.unitsNote} ${i.jointsNote} ${i.price.note}`),
                refs([...i.sources, ...i.price.sources]),
            ]),
        ),
        mdTable(
            ["Drive", "Goes into", "Dollars", "Joints"],
            jointFlows(v).map((f) => [
                mdText(jointLabel(f.joint)),
                robotLabel(f.robot),
                usdText(f.usd),
                exactCount(f.joints),
            ]),
        ),
    ].join("\n\n");
}

function bottomUpSection(): string {
    const d = HUMANOID_DESIGNS;
    return [
        BOTTOM_UP_FORMULA,
        `Today's designs: ${HUMANOID_JOINTS} actuators in the median humanoid, ${d.low} to ${d.high} by design, across ${d.basisNote} ${d.handsNote} Each humanoid carries $${exactCount(CROSS_CHECK.perRobot)} of actuators (Bank of America, 2030 parts cost, hands left out).`,
        `Not counted among the designs: ${d.leftOut.map((r) => `${r.name} (${r.why.replace(/\.$/, "")})`).join("; ")}.`,
        `Factory robots in 2025: ${exactCount(FACTORY.robots)} robots x ${FACTORY_JOINTS_EACH} joints = ${exactCount(FACTORY.actuators)} joints, about ${roughUsd(FACTORY.usd)}. ${FACTORY_PRICE.note} ${RV_NOTE}`,
        `Humanoids match factory robots at about ${roundCount(OVERTAKE.joints)} humanoids a year by joints, and about ${roundCount(OVERTAKE.usd)} by dollars.`,
        "Robots shipped in one year, not robots in use. Both prices stay flat in every year.",
        mdTable(
            [
                "Humanoids in a year",
                "Year and publisher",
                "Actuators needed",
                "Times factory joints",
                "Dollars",
                "Times factory dollars",
                "Sources",
            ],
            HUMANOID_POINTS.map((p) => {
                const b = bottomUp(p.humanoids);
                return [
                    exactCount(p.humanoids),
                    mdText(
                        `${p.year}${p.projected ? " projected" : ""}, ${p.publisher}`,
                    ),
                    exactCount(b.actuators),
                    formatTimes(b.timesFactory),
                    roughUsd(b.usd),
                    formatTimes(b.timesFactoryUsd),
                    refs(p.sources),
                ];
            }),
        ),
        ...[PRICE_CHECK, ...SIZE_CHECK].map(mdText),
    ].join("\n\n");
}

function aiSection(): string {
    const cell = (v: FlowView, robot: (typeof AI_ROBOTS)[number]) => {
        const input = v.inputs.find((i) => i.robot === robot);
        if (!input) return "no forecast found";
        return `${exactCount(input.units)} robots, ${exactCount(jointTotal(v, robot))} joints, ${usdText(dollarTotal(v, robot))}`;
    };
    return [
        "## AI robotics by robot (our estimate)",
        [AI_ROBOTICS_DEFINITION, AI_ARMS_NOTE, CONTEXT_NOTE, AI_SIZE_NOTE].join(" "),
        "Cobots and other factory arms add up to IFR's industrial robot count.",
        mdTable(
            [
                "Robot",
                ...FLOW_VIEWS.map((v) =>
                    v.projected
                        ? `${v.year} projected, ${mdText(v.publisher)}`
                        : String(v.year),
                ),
            ],
            AI_ROBOTS.map((r) => [
                scopedLabel(r),
                ...FLOW_VIEWS.map((v) => cell(v, r)),
            ]),
        ),
    ].join("\n\n");
}

function armSection(): string {
    const cells = (v: FlowView, metric: ArmMetric) => {
        const text = metric === "usd" ? roughUsd : exactCount;
        const needed = armShareNeeded(v, metric);
        return [
            text(armsTotal(v, metric)),
            text(humanoidTotal(v, metric)),
            needed < 1 ? `${Math.floor(needed * 100) + 1}%` : "more than all of them",
        ];
    };
    return [
        "## Robot arms against humanoids around 2030 (our estimate, projected)",
        `Forecasts of all robot arms: ${armRange("usd")
            .map(
                (p) =>
                    `${p.publisher} ${exactCount(p.robots)} robots in ${p.year}, ${roughUsd(p.amount)} of actuators ${refs(p.sources)}`,
            )
            .join("; ")}. ${ARM_RANGE_NOTE}`,
        `The table uses IFR's. Counting every robot arm, arms are ahead of humanoids in ${armsAhead("usd")} of ${ARM_RACE.length} forecasts by dollars and ${armsAhead("joints")} of ${ARM_RACE.length} by joints. ${ARM_PRICE_NOTE} ${ARM_SHARE_NOTE}`,
        mdTable(
            [
                "Humanoid forecast",
                "Arms, dollars",
                "Humanoids, dollars",
                "Share of arms that must run AI to pass, by dollars",
                "Arms, joints",
                "Humanoids, joints",
                "Share by joints",
            ],
            ARM_RACE.map((v) => [
                mdText(v.publisher),
                ...cells(v, "usd"),
                ...cells(v, "joints"),
            ]),
        ),
    ].join("\n\n");
}

function growthSection(): string {
    return [
        "## Humanoid shipments, year on year",
        `${GROWTH_NOTE} ${COUNTS_2025}`,
        `Quadrupeds grew ${formatTimes(QUADRUPED_YEAR_ON_YEAR.times)}x over the same half year, from ${exactCount(QUADRUPED_YEAR_ON_YEAR.before)} to ${exactCount(QUADRUPED_YEAR_ON_YEAR.after)} (Smart Analytics Global). ${refs(QUADRUPED_YEAR_ON_YEAR.sources)}`,
        mdTable(
            [
                "From",
                "To",
                "Kind",
                "Humanoids before",
                "Humanoids after",
                "Times over the step",
                "Times per year",
                "Publisher",
                "Sources",
            ],
            HUMANOID_GROWTH.map((g) => [
                g.from,
                g.to,
                g.projected ? "projection" : "actual",
                exactCount(g.before),
                exactCount(g.after),
                formatTimes(g.times),
                formatTimes(g.timesPerYear),
                mdText(g.publisher),
                refs(g.sources),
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
                ["Group", "Part", "Robots"],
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
        `The actuator market for AI robotics: published sizes and forecasts, and our estimate of which robots the actuators go into. As of ${MARKET_AS_OF}. Same data as JSON: ${mdLink("/api/v1/market", absoluteUrl("/api/v1/market"))}, or MCP get_market.`,
        "## How big it is",
        "Past years, not projections. Different publishers, years and definitions. The sizes do not add up or nest exactly.",
        scopes,
        aiSection(),
        armSection(),
        growthSection(),
        "## Published forecasts",
        ...MARKET_CHARTS.map(chartSection),
        "## 2025 against 2030 (projected)",
        "2025 has happened; every 2030 view is a projection. Our estimate: robots shipped times joints per robot, at a flat price per joint. No publisher splits this. Each 2030 view uses one publisher's humanoid forecast.",
        ...FLOW_VIEWS.map(flowSection),
        "Left out:",
        bullets(FLOW_GAPS.map(mdText)),
        "## What drives it (our estimate)",
        bottomUpSection(),
        "## Factory robots by region and industry",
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
            "Published actuator and robot market figures for AI robotics (robot arms, humanoids, quadrupeds) per publisher, with our estimate of robot joints shipped by drive and robot type.",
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
        "The actuator market for AI robotics: robot arms, humanoids and quadrupeds. Humanoid shipments year on year, forecasts to 2035 and demand by robot, every figure cited.",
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
