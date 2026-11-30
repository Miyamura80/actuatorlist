import { FUNDS, INVESTORS_PATH } from "@/investors";
import { METALS_AS_OF, METALS_PATH } from "@/supply-chain/metals";
import {
    INVESTOR_TYPES,
    INVESTOR_TYPE_LABEL,
    METAL_INVESTORS,
    METAL_INVESTORS_PATH,
    dealStartup,
} from "@/supply-chain/metals/investors";
import { METAL_STARTUPS_PATH } from "@/supply-chain/metals/startups";
import { absoluteUrl } from "../../site";
import * as ld from "../jsonld";
import { mdTable, mdText } from "../md";
import type { Page } from "../page-types";
import { footnotes } from "./footnotes";

// Markdown twin of /metals/investors: the named backers of each magnet metal
// startup, grouped by kind of money, and the top funds that have none.

const TITLE = "Magnet metal investors";
const DESCRIPTION =
    "Who funds the startups refining, recycling and pressing magnet metals: corporates, governments, asset managers and venture funds, round by round, and which top venture funds have no bet.";

export function metalInvestorsBody(): string {
    const fn = footnotes();
    const inTop = new Set(
        METAL_INVESTORS.flatMap((i) => (i.topFund ? [i.topFund] : [])),
    );
    const sideline = FUNDS.filter((f) => !inTop.has(f.name)).map((f) => f.name);
    const joined = FUNDS.filter((f) => inTop.has(f.name)).map((f) => f.name);
    const groups = INVESTOR_TYPES.map((t) => {
        const names = METAL_INVESTORS.filter((i) => i.type === t).map((i) => i.name);
        return `- **${INVESTOR_TYPE_LABEL[t]} (${names.length}):** ${names.join(", ")}`;
    });
    const rows = METAL_INVESTORS.flatMap((i) =>
        i.deals.map((d) => [
            mdText(i.name),
            INVESTOR_TYPE_LABEL[i.type],
            mdText(dealStartup(d).name),
            `${mdText(d.round)}, ${d.year}${fn.ref(d.sources)}`,
            d.lead ? "Led" : "Joined",
        ]),
    );
    return `# Who is paying for the magnet metal chain?

${DESCRIPTION} As of ${METALS_AS_OF}. Interactive version: ${absoluteUrl(METAL_INVESTORS_PATH)}. The startups: ${absoluteUrl(METAL_STARTUPS_PATH)}. The whole chain: ${absoluteUrl(METALS_PATH)}.

**${sideline.length} of ${FUNDS.length} top venture funds from ${absoluteUrl(INVESTORS_PATH)} have no magnet metal bet on record.**${joined.length ? ` Backing one: ${joined.join(", ")}.` : ""} The others: ${sideline.join(", ")}.

## Investors by kind of money

${groups.join("\n")}

## Rounds

${mdTable(["Investor", "Kind", "Startup", "Round", "Role"], rows)}

## Method

Only investors a press release or news report names are listed, so most rounds have more backers than shown. Equity and grants count; loans do not. Venture arms of companies count as corporates. Paid databases were not checked.

${fn.section()}`;
}

export const METAL_INVESTORS_PAGE: Page = {
    path: METAL_INVESTORS_PATH,
    kind: "spa",
    title: TITLE,
    description: DESCRIPTION,
    body: metalInvestorsBody,
    jsonLd: () => [
        ld.webPage("WebPage", METAL_INVESTORS_PATH, TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Magnet metals", path: METALS_PATH },
            { name: "Investors", path: METAL_INVESTORS_PATH },
        ]),
    ],
};
