import {
    HUB_COUNTRIES,
    HUB_STOPS,
    SC_LEDE,
    SC_PATH,
    SC_TITLE,
} from "@/supply-chain/hub";
import * as ld from "../jsonld";
import { bullets, mdLink } from "../md";
import type { Page } from "../page-types";

// Markdown twin of /sc: every supply chain page in chain order, then the
// country pages.

const DESCRIPTION =
    "The actuator supply chain hub: magnet metals, startups and investors, manufacturing, CNC machines, bills of materials, the idiot index, alternatives, policy and country pages.";

function hubBody(): string {
    const chain = bullets(
        HUB_STOPS.map((s) => {
            const count = s.count !== undefined ? `: ${s.count} ${s.unit}` : "";
            return `${s.stage}: ${mdLink(s.label, s.href)}${count}`;
        }),
    );
    const countries = HUB_COUNTRIES.length
        ? `\n\n## By country\n\n${bullets(HUB_COUNTRIES.map((c) => `${mdLink(c.name, c.href)}: ${c.companies} companies, ${c.sites} sites`))}`
        : "";
    return `# ${SC_TITLE}\n\n${SC_LEDE}\n\n## The chain\n\n${chain}${countries}\n`;
}

export const SC_PAGE: Page = {
    path: SC_PATH,
    kind: "spa",
    title: SC_TITLE,
    description: DESCRIPTION,
    body: hubBody,
    jsonLd: () => [
        ld.webPage("CollectionPage", SC_PATH, SC_TITLE),
        ld.breadcrumbs([
            { name: "Home", path: "/" },
            { name: SC_TITLE, path: SC_PATH },
        ]),
    ],
};
