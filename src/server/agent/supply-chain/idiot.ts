import { idiotText } from "@/supply-chain/bom/format";
import { BOM_PATH } from "@/supply-chain/bom/path";
import {
    BANDS,
    BAND_KIND,
    BAND_LABEL,
    type Band,
    CHAIN_GAPS,
    CHAIN_STEPS,
    COMPARED,
    CUP,
    CUTS,
    CUTS_WITHOUT_FIGURES,
    type Cut,
    IDIOT_AS_OF,
    IDIOT_PATH,
    JOINTS,
    METAL_LOSSES,
    PARTS,
    SWARF_RECOVERY,
    TERM_SOURCE,
    cupLostSteelUsd,
} from "@/supply-chain/idiot";
import { dollars, percent } from "@/supply-chain/idiot/text";
import { MANUFACTURING_PATH } from "@/supply-chain/processes/path";
import { DATA_LICENSE, SITE_URL, absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { bullets, mdTable } from "../md";
import type { Page } from "../page-types";
import { type Footnotes, footnotes } from "./footnotes";

// Markdown twin of /idiot: the same numbers as the page, from the same sums.

const TITLE = "The idiot index of robot actuators";
const DESCRIPTION =
    "Robot joints cost 35 to 273 times the metal in them. See where the price piles up from metal to joint, and how much of the gap is waste, work, profit or unknown.";

const amount = (c: Cut, n: number) =>
    c.unit === "USD"
        ? dollars(n, true)
        : c.unit === "share"
          ? percent(n)
          : `~${idiotText(n)}`;

function jointTable(fn: Footnotes): string {
    const band = (j: (typeof JOINTS)[number], b: Band) =>
        b === "profit" && !j.profitKnown ? "not public" : dollars(j.bands[b], true);
    return mdTable(
        ["US$ per joint", ...JOINTS.map((j) => j.label)],
        [
            ["Price", ...JOINTS.map((j) => fn.value(j.price))],
            ["Idiot index", ...JOINTS.map((j) => `~${idiotText(j.index)}`)],
            ...BANDS.map((b) => [
                `${BAND_LABEL[b]} (${BAND_KIND[b].toLowerCase()})`,
                ...JOINTS.map((j) => band(j, b)),
            ]),
            [
                "Range of metal cut away",
                ...JOINTS.map(
                    (j) => `${dollars(j.lostRange[0])} to ${dollars(j.lostRange[1])}`,
                ),
            ],
            ["How it was priced", ...JOINTS.map((j) => j.volume)],
        ],
    );
}

function idiotBody(): string {
    const fn = footnotes();
    const lostShare = percent(
        (CUP.billetG.value - CUP.partG.value) / CUP.billetG.value,
    );
    return `# ${TITLE}

The idiot index is Elon Musk's name for a part's price divided by the cost of its raw material${fn.ref(TERM_SOURCE.sources)}. As of ${IDIOT_AS_OF}. A high index is not all waste: it says the money goes somewhere other than the material. "~" marks an estimate. Joint figures are the same sums as [the bill of materials](${absoluteUrl(`${BOM_PATH}.md`)}), with metal at September 2026 prices. Interactive page: ${absoluteUrl(IDIOT_PATH)}.

## Where a joint's price goes

${jointTable(fn)}

"${BAND_LABEL.unknown}" is what is left over: labour, machines, slow grinding, rejected parts and unnamed margins. Some is real work and some is waste, and nobody has published the split. Metal cut away is our sum: each part's metal, times the lost share below, divided by the share kept. Copper wire, boards, forged bearing rings, screws and pressed gears have no published loss rate and count as zero.

## Price for every $1 of metal

Prices are from different years and volumes, so read these as sizes, not a ranking.

${mdTable(
    ["What", "Index", "Price", "Metal", "Year", "Volume", "Basis"],
    COMPARED.map((c) => [
        `${c.label}${fn.ref(c.sources)}`,
        `~${idiotText(c.index)}`,
        dollars(c.price),
        dollars(c.metal, true),
        c.year,
        c.volume,
        c.note,
    ]),
)}

## The worst parts

${mdTable(
    ["Part", "Joint", "Cost", "Metal", "Index", "What it does"],
    PARTS.map((p) => [
        p.label,
        p.joint,
        dollars(p.cost, true),
        dollars(p.metal, true),
        `~${idiotText(p.index)}`,
        p.plain,
    ]),
)}

## One steel cup

A 50 mm flexspline, the bending cup of a strain-wave gear, starts as ${fn.value(CUP.billetG)} of steel and ends as ${fn.value(CUP.partG)}: ${lostShare} is cut away. That steel is worth ${dollars(cupLostSteelUsd(), true)}. The finished cup costs ${fn.value(CUP.cutUsd)}.

## Metal lost by way of making

${bullets(METAL_LOSSES.map((l) => `${l.label}: ${fn.value(l.lost)}. ${l.lost.note ?? ""}`))}

## Price in and out of each step

${mdTable(
    ["Step", "Scope", "In", "Out", "Times"],
    CHAIN_STEPS.map((s) => [
        `${s.label}${fn.ref(s.sources)}`,
        s.scope,
        dollars(s.from, true),
        dollars(s.to, true),
        `~${idiotText(s.to / s.from)}`,
    ]),
)}

No figure:

${bullets(CHAIN_GAPS.map((g) => `${g.label}: ${g.why}`))}

## What shrinks it

${bullets(CUTS.map((c) => `${c.label}: ${amount(c, c.before)} (${c.beforeLabel}) to ${amount(c, c.after)} (${c.afterLabel})${fn.ref(c.sources)}. ${c.how} ${c.catch}`))}

A lab process recovered ${fn.value(SWARF_RECOVERY)} of the rare earths in magnet grinding waste. We found no published figure we could open for ${CUTS_WITHOUT_FIGURES.join("; ")}.

See [how the parts are made](${absoluteUrl(`${MANUFACTURING_PATH}.md`)}).

${fn.section()}`;
}

export const IDIOT_PAGE: Page = {
    path: IDIOT_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: idiotBody,
    jsonLd: () => [
        ld.webPage("WebPage", IDIOT_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: TITLE, path: IDIOT_PATH },
        ]),
        {
            "@type": "Dataset",
            "@id": `${SITE_URL}${IDIOT_PATH}#index`,
            name: "Idiot index of robot actuators",
            description: DESCRIPTION,
            url: absoluteUrl(IDIOT_PATH),
            isAccessibleForFree: true,
            license: DATA_LICENSE.url,
            creditText: DATA_LICENSE.credit,
            dateModified: IDIOT_AS_OF,
            distribution: [
                {
                    "@type": "DataDownload",
                    encodingFormat: "text/markdown",
                    contentUrl: absoluteUrl(`${IDIOT_PATH}.md`),
                },
            ],
        },
    ],
};
