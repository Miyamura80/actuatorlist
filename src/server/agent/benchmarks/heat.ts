import {
    BENCHMARKS_AS_OF,
    BENCHMARKS_PATH,
    type BenchmarkRun,
    INDEPENDENCE_LABEL,
} from "@/benchmarks";
import {
    HEAT_PATH,
    HEAT_TITLE,
    allMakerTests,
    conditionRows,
    heatLeftOut,
    heatRuns,
    heldFor,
    leftOutReason,
} from "@/benchmarks/heat";
import { DATA_LICENSE, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdLink, mdTable, mdText } from "../md";
import type { Page } from "../page-types";
import { actuatorLink, runLink, sourceCell } from "./markdown";

// Markdown twin of /heat-curves (every point of every curve, the test
// conditions and the runs left off the chart) and its Dataset JSON-LD.

const TITLE = "Robot actuator heat curves";
const DESCRIPTION =
    "How long robot actuators hold a given torque before their heat limit: maker-published overload curves with the heat sink, speed and winding limit of each test.";

const points = (r: BenchmarkRun) =>
    (r.thermal ?? []).map((p) => `${p.torqueNm} N·m ${heldFor(r, p)}`).join("; ");

function pointsTable(): string {
    return mdTable(
        ["Actuator", "Torque held", "Run"],
        heatRuns().map((r) => [actuatorLink(r.actuatorId), points(r), runLink(r)]),
    );
}

function conditionsTable(): string {
    const runs = heatRuns();
    const heads = runs[0] ? conditionRows(runs[0]).map(([label]) => label) : [];
    return mdTable(
        ["Actuator", "Tested by", ...heads, "Source"],
        runs.map((r) => [
            actuatorLink(r.actuatorId),
            r.independence === "vendor"
                ? "The maker"
                : INDEPENDENCE_LABEL[r.independence],
            ...conditionRows(r).map(([, value]) => value),
            sourceCell(r),
        ]),
    );
}

const leftOut = () =>
    heatLeftOut()
        .map(
            (r) =>
                `- ${actuatorLink(r.actuatorId)} (${runLink(r)}): ${mdText(leftOutReason(r))} Its points: ${points(r)}.`,
        )
        .join("\n");

function heatBody(): string {
    return `# ${TITLE}

How long an actuator holds a torque before it reaches its heat limit. Each point is one overload test: a torque, and the time it was held until the limit, or that the limit was not reached. These are times, not temperature readings. As of ${BENCHMARKS_AS_OF}, ${allMakerTests() ? "every curve is published by the actuator's own maker and none is an independent test" : "some curves are the maker's own test; the conditions table says which"}. Heat sinks, speeds, room temperatures and winding limits differ between tests, so the curves are not a ranking. Chart: ${absoluteUrl(HEAT_PATH)}. The same runs as JSON: ${absoluteUrl("/api/v1/benchmarks")}. MCP tool: get_benchmarks. All measurements: ${mdLink("Measured benchmarks", absoluteUrl(BENCHMARKS_PATH))}.

## Curves

${pointsTable()}

## Test conditions

${conditionsTable()}

## Not on the chart

${leftOut()}`;
}

export const HEAT_PAGE: Page = {
    path: HEAT_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: heatBody,
    jsonLd: () => [
        ld.webPage("WebPage", HEAT_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: HEAT_TITLE, path: HEAT_PATH },
        ]),
        {
            "@type": "Dataset",
            name: TITLE,
            description: DESCRIPTION,
            url: absoluteUrl(HEAT_PATH),
            isAccessibleForFree: true,
            license: DATA_LICENSE.url,
            dateModified: BENCHMARKS_AS_OF,
            variableMeasured: ["Torque held (N·m)", "Time to heat limit (s)"],
            measurementTechnique:
                "Overload tests published by each actuator's maker: constant torque until the thermal limit",
            distribution: [
                {
                    "@type": "DataDownload",
                    encodingFormat: "application/json",
                    contentUrl: absoluteUrl("/api/v1/benchmarks"),
                },
                {
                    "@type": "DataDownload",
                    encodingFormat: "text/markdown",
                    contentUrl: absoluteUrl(`${HEAT_PATH}.md`),
                },
            ],
        },
    ],
};
