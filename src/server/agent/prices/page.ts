import { getActuator } from "@/catalog";
import {
    CAUSATION_NOTE,
    INDEX_METHOD,
    METHOD_LABEL,
    PRICES_AS_OF,
    PRICES_PATH,
    PRICE_POINTS,
    type PriceChange,
    TYPE_NAME,
    type TypeRow,
    actuatorsWithHistory,
    dollars,
    groupStats,
    historyFor,
    metalsOverlay,
    monthOf,
    monthYear,
    percent,
    priceBoard,
    priceHistoryApiPath,
    priceYears,
    seriesNote,
    typeFinding,
    verdictText,
} from "@/prices";
import { formatValue, isOwnSource, sourceOf } from "@/trends";
import { DATA_LICENSE, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { toAbsolute } from "../jsonld";
import { bullets, mdLink, mdTable, mdText, usd } from "../md";
import type { Page } from "../page-types";

// Markdown twin and JSON-LD of /prices: the finding, a row per actuator type,
// every model with its comparable changes, and the two folded charts.

const TITLE = "Actuator prices";

// The page's own words for a change: "up 35%", "same", "not yet".
const moved = (c: PriceChange | null) => {
    if (!c) return "not yet";
    const what =
        c.change === 0
            ? "same"
            : `${c.change > 0 ? "up" : "down"} ${percent(c.change)}`;
    return `${what} since ${monthYear(c.from.date)}`;
};

function typeChange(t: TypeRow): string {
    const start = t.index[0];
    if (!start) return "too early to tell";
    const since = `since ${monthOf(start.t)}`;
    const n = t.compared.length;
    if (t.change === null)
        return t.moved.length
            ? `mostly unchanged ${since} (${t.moved.length} of ${n} moved)`
            : `unchanged ${since} (${n} compared)`;
    return `${t.change > 0 ? "up" : "down"} ${percent(t.change)} ${since} (${n} compared)`;
}

function typeSection(): string {
    return [
        "## By actuator type",
        mdTable(
            ["Type", "Models", "Typical price now", "Range", "Change"],
            priceBoard().types.map((t) => [
                TYPE_NAME[t.category],
                String(t.rows.length),
                dollars(t.median),
                `${dollars(t.rows[0]?.now.priceUsd ?? 0)} to ${dollars(t.rows.at(-1)?.now.priceUsd ?? 0)}`,
                typeChange(t),
            ]),
        ),
        "The typical price is the middle one of each type. A type's change is the average move of the actuators we can compare, and needs two of them with a year or more of prices.",
    ].join("\n\n");
}

function modelTable(t: TypeRow): string {
    const f = typeFinding(t);
    return [
        `### ${TYPE_NAME[t.category]}`,
        `${f.lead} ${f.rest}`,
        mdTable(
            [
                "Model",
                "Price now",
                "Past year",
                "Since first price",
                "Price per N·m",
                "History",
            ],
            t.rows.map((r) => [
                mdLink(mdText(r.name), `/actuators/${r.id}`),
                `${dollars(r.now.priceUsd)} (${r.now.date})`,
                moved(r.year),
                moved(r.all),
                r.now.usdPerNm === null ? "n/a" : usd(r.now.usdPerNm),
                mdLink("JSON", absoluteUrl(priceHistoryApiPath(r.id))),
            ]),
        ),
    ].join("\n\n");
}

function modelSection(): string {
    return [
        "## Every model",
        'A price is compared only with an older price of the same product, on the same shop page, at least a year apart, and each seen on two or more days. A new shop, version, warehouse or a one-week sale does not count; "not yet" means there is no such older price. The API field change_1y and the notes below are not filtered this way.',
        ...priceBoard().types.map(modelTable),
        bullets(
            actuatorsWithHistory().flatMap((id) => {
                const note = seriesNote(id);
                return note ? [`${getActuator(id)?.name ?? id}: ${note}`] : [];
            }),
        ),
    ].join("\n\n");
}

// Price per unit of torque by country and brand in the latest year with prices.
function groupSection(): string {
    const year = priceYears().at(-1);
    if (year === undefined) return "";
    const table = (by: "country" | "brand", head: string) =>
        mdTable(
            [head, "Actuators", "Min", "Median", "Max"],
            groupStats(by, year).map((g) => [
                mdText(g.group),
                String(g.n),
                formatValue(g.min),
                formatValue(g.median),
                formatValue(g.max),
            ]),
        );
    return [
        `## Price per unit of torque by country and brand (${year})`,
        "US dollars per N·m of peak torque. Each actuator counts once: its last price that year. Cheapest median first.",
        table("country", "Country"),
        table("brand", "Brand"),
    ].join("\n\n");
}

function metalsSection(): string {
    const { index, metal, lags } = metalsOverlay();
    const m = new Map(metal.map((x) => [x.year, x]));
    const rows = index.map((i) => {
        const x = m.get(i.year);
        return [
            String(i.year),
            i.value === null ? "n/a" : i.value.toFixed(1),
            String(i.actuators),
            x
                ? `${formatValue(x.usdPerKg)}${x.carried ? ` (carried from ${x.date})` : ""}`
                : "n/a",
        ];
    });
    return [
        "## Actuator prices and magnet metal (NdPr oxide)",
        mdTable(["Year", "Actuator index", "Actuators", "NdPr oxide (US$/kg)"], rows),
        `Index: ${INDEX_METHOD} NdPr oxide is the FOB China series on ${mdLink("/metals", absoluteUrl("/metals"))}: for each year, the reading for June, or the latest earlier reading when June has none.`,
        bullets(
            lags.map(
                (l) =>
                    `NdPr leading by ${l.lag} ${l.lag === 1 ? "year" : "years"}: r = ${l.r === null ? "n/a" : l.r.toFixed(2)} over ${l.n} yearly changes`,
            ),
        ),
        CAUSATION_NOTE,
    ].join("\n\n");
}

function sourcesSection(): string {
    const ids = [
        ...new Set(
            PRICE_POINTS.flatMap((p) => p.sources).filter(
                (id) => !isOwnSource(id) && !id.startsWith("url:"),
            ),
        ),
    ];
    return `## Sources\n\nCurated points (from /trends):\n\n${ids
        .map(
            (id, i) =>
                `${i + 1}. ${mdLink(sourceOf(id).title, toAbsolute(sourceOf(id).url))} (${sourceOf(id).reuse})`,
        )
        .join(
            "\n",
        )}\n\nSnapshot points cite the product page they were read from; current prices are the catalog's (CC BY 4.0).`;
}

function pricesBody(): string {
    const n = actuatorsWithHistory().length;
    const multi = actuatorsWithHistory().filter(
        (id) => historyFor(id).length > 1,
    ).length;
    const v = verdictText(priceBoard().verdict);
    return `Are robot actuators getting cheaper? ${v.lead} ${v.rest}

Dated list prices for ${n} catalog actuators, ${PRICE_POINTS.length} points, as of ${PRICES_AS_OF}. ${multi} actuators have more than one dated price so far; the rest have only the current catalog price. A weekly workflow reads each product page (JSON-LD, Shopify or WooCommerce product data, then the page's price element), converts to US dollars with that day's ECB rate and opens a pull request; a Wayback Machine back-fill adds at most one past snapshot per month. Every point records its method, page URL and FX rate.

Methods: ${Object.entries(METHOD_LABEL)
        .map(([k, v]) => `${k} (${v.toLowerCase()})`)
        .join(
            ", ",
        )}. Out-of-stock listings, and prices for another option than the catalog describes (a motor without its driver board), are kept with a flag and left out of every comparison.

Per actuator as JSON: ${mdLink("/api/v1/prices/{actuatorId}", absoluteUrl("/api/v1/prices/dynamixel-xm430-w350-t"))}, or MCP get_price_history. The curated sample also appears on ${mdLink("/trends", absoluteUrl("/trends"))}.

${typeSection()}

${modelSection()}

${groupSection()}

${metalsSection()}

${sourcesSection()}`;
}

function pricesDataset(): Record<string, unknown> {
    const years = PRICE_POINTS.map((p) => Number(p.date.slice(0, 4)));
    return {
        "@type": "Dataset",
        name: "actuatorlist price history: dated actuator list prices",
        description:
            "Dated list prices per catalog actuator with method, page URL and FX rate, price changes per model and actuator type between comparable listings, and a price index against NdPr oxide.",
        url: absoluteUrl(PRICES_PATH),
        license: DATA_LICENSE.url,
        creditText: DATA_LICENSE.credit,
        isAccessibleForFree: true,
        temporalCoverage: `${Math.min(...years)}/${Math.max(...years)}`,
        variableMeasured: ["List price (USD)", "Price per peak torque (USD/N·m)"],
        distribution: [
            {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: absoluteUrl("/api/v1/prices/dynamixel-xm430-w350-t"),
            },
        ],
    };
}

export const PRICES_PAGE: Page = {
    path: PRICES_PATH,
    kind: "spa",
    title: TITLE,
    description:
        "What robot actuators cost now and before: typical price and change per actuator type, every model with its dated price history, and prices by country and brand.",
    body: pricesBody,
    jsonLd: () => [
        ld.webPage("CollectionPage", PRICES_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: TITLE, path: PRICES_PATH },
        ]),
        pricesDataset(),
    ],
};
