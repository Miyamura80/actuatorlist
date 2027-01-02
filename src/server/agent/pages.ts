import { ACTUATORS, getActuator } from "@/catalog";
import { compareBody } from "./compare";
import { HOME_IMAGE } from "./html/head";

import { INVESTORS_PATH } from "@/investors";
import { CONTRIBUTORS, CONTRIBUTORS_PATH } from "@/people";
import { STARTUPS_PATH } from "@/startups";
import { HEAT_PAGE } from "./benchmarks/heat";
import { BENCHMARKS_PAGE } from "./benchmarks/page";
import {
    actuatorBody,
    actuatorPath,
    actuatorSummary,
    categoryLabel,
} from "./catalog-md";
import { contributorsBody, personNode } from "./contributors";
import { EDITORIAL_PAGES } from "./editorial";
import { GENERATED_COMPARISON_PAGES } from "./generated-comparisons";
import { foldSections } from "./html/body";
import { HUMANOID_GUIDE } from "./humanoid-guide";
import { HUMANOIDS_PAGE } from "./humanoids";
import { investorsBody } from "./investors";
import * as ld from "./jsonld";
import { PATHS } from "./links";
import { agentsBody } from "./manifests";
import { MARKET_PAGE } from "./market/page";
import { mdDocument } from "./md";
import investorsCardStamp from "./og-cards/investors.json";
import startupsCardStamp from "./og-cards/startups.json";
import { OPEN_SOURCE_PAGE } from "./open-source/page";
import {
    actuatorsBody,
    faqItems,
    faqSection,
    homeBody,
    robotsBody,
    topBy,
} from "./pages-md";
import { PATENTS_PAGE } from "./patents/page";
import { PEOPLE_PAGE } from "./people/page";
import { PRICES_PAGE } from "./prices/page";
import { ARM_GUIDE } from "./robot-types/arm-guide";
import { QDD_GUIDE } from "./robot-types/qdd-guide";
import { SDK_PAGE } from "./sdk";
import { actuatorSeoTitle } from "./seo-titles";
import { siteIndexBody, siteIndexHtml } from "./site-index/render";
import { startupsBody } from "./startups";
import { ALTS_PAGE } from "./supply-chain/alts";
import { BOM_CASE_PAGES, BOM_INDEX_PAGE } from "./supply-chain/bom";
import { CNC_PAGE } from "./supply-chain/cnc";
import { COUNTRY_PAGE_ENTRIES } from "./supply-chain/country";
import { SC_PAGE } from "./supply-chain/hub";
import { IDIOT_PAGE } from "./supply-chain/idiot";
import { MANUFACTURING_PAGE } from "./supply-chain/manufacturing";
import { METAL_INVESTORS_PAGE } from "./supply-chain/metal-investors";
import { METAL_MARKET_PAGE } from "./supply-chain/metal-market";
import { METAL_REGION_PAGES } from "./supply-chain/metal-regions";
import { METAL_STARTUPS_PAGE } from "./supply-chain/metal-startups";
import { METALS_PAGE } from "./supply-chain/metals";
import { HIDDEN_PAGES } from "./supply-chain/pages";
import { POLICY_PAGE } from "./supply-chain/policy";
import { TOOL_PAGES } from "./tools";
import { TRENDS_PAGE } from "./trends/page";
import { aboutBody, contactBody, privacyBody } from "./trust";

// Every HTML page the site serves, with the metadata and markdown body shared
// by the HTML head, the prerendered root, the .md twin and the sitemap.
//
// "spa" pages are the React app's routes: the server enriches the built shell.
// "static" pages are rendered entirely on the server.

export type { Page } from "./page-types";
import type { Page } from "./page-types";

const HOME: ld.Crumb = { name: "Home", path: "/" };

function sub<K extends Page["kind"]>(
    path: string,
    kind: K,
    title: string,
    description: string,
    body: () => string,
    pageType = "CollectionPage",
) {
    return {
        path,
        kind,
        title,
        description,
        body,
        jsonLd: () => [
            ld.webPage(pageType, path, title),
            ld.breadcrumbs([HOME, { name: title, path }]),
        ],
    };
}

const STATIC_PAGES: Page[] = [
    sub(
        "/compare",
        "spa",
        "Compare actuators",
        "Pick two to four robot actuators for a visual, shareable specification comparison with source and revision caveats.",
        compareBody,
    ),
    {
        ...sub(
            "/faq",
            "static",
            "Frequently asked questions",
            "Answers about robot actuators, catalog sources and free API access.",
            () => `# Frequently asked questions\n\n${faqSection()}`,
            "FAQPage",
        ),
        jsonLd: () => [
            ld.faqPage(faqItems()),
            ld.breadcrumbs([HOME, { name: "FAQ", path: "/faq" }]),
        ],
    },
    ...EDITORIAL_PAGES,
    ...GENERATED_COMPARISON_PAGES,
    HUMANOID_GUIDE,
    QDD_GUIDE,
    ARM_GUIDE,
    ...TOOL_PAGES,
    {
        path: "/",
        kind: "spa",
        image: HOME_IMAGE,
        title: "actuatorlist: robot actuator leaderboard and spec database",
        description:
            "Compare robot actuators by torque, weight, torque density and price. Browse QDD motors, integrated joints, smart servos and reducers.",
        body: homeBody,
        jsonLd: () => [
            ld.website(),
            ld.organization(),
            ld.dataset(),
            ...ld.software(),
            ld.itemList(
                "Highest torque density actuators",
                topBy("torque_density_nm_per_kg", undefined, 10),
            ),
        ],
    },
    sub(
        "/actuators",
        "spa",
        "Robot actuators compared by torque, mass and price",
        `Compare ${ACTUATORS.length} robot actuators across brands: shortlists for quadruped legs, humanoid joints and robot arms with rated torque, mass and price.`,
        actuatorsBody,
    ),
    sub(
        "/robots",
        "spa",
        "Robots and the actuators inside them",
        "Which motor sits in each joint of real robot arms and legged robots, linked to actuator specs.",
        robotsBody,
    ),
    {
        ...sub(
            STARTUPS_PATH,
            "spa",
            "Actuator startups",
            "Funded startups making robot actuators, motors or their production lines, compared by money raised, with country, drive type, latest round and lead investor.",
            startupsBody,
        ),
        // The image's own hash, so link-preview scrapers refetch a new card.
        image: `${PATHS.ogStartups}?v=${startupsCardStamp.version}`,
    },
    {
        ...sub(
            INVESTORS_PATH,
            "spa",
            "Actuator investors",
            "Which of 29 top venture funds have backed actuator makers or robot hardware, and which are still on the sidelines.",
            investorsBody,
        ),
        image: `${PATHS.ogInvestors}?v=${investorsCardStamp.version}`,
    },
    HUMANOIDS_PAGE,
    OPEN_SOURCE_PAGE,
    SC_PAGE,
    CNC_PAGE,
    METALS_PAGE,
    ...METAL_REGION_PAGES,
    METAL_MARKET_PAGE,
    METAL_STARTUPS_PAGE,
    METAL_INVESTORS_PAGE,
    POLICY_PAGE,
    BENCHMARKS_PAGE,
    HEAT_PAGE,
    MANUFACTURING_PAGE,
    ALTS_PAGE,
    BOM_INDEX_PAGE,
    ...BOM_CASE_PAGES,
    IDIOT_PAGE,
    ...COUNTRY_PAGE_ENTRIES,
    SDK_PAGE,
    PEOPLE_PAGE,
    TRENDS_PAGE,
    MARKET_PAGE,
    PRICES_PAGE,
    PATENTS_PAGE,
    sub(
        PATHS.agentsPage,
        "spa",
        "actuatorlist for AI agents",
        "Connect an AI agent to actuatorlist: MCP server, REST API, markdown twins and llms.txt. No key needed.",
        agentsBody,
        "WebPage",
    ),
    {
        ...sub(
            PATHS.siteIndex,
            "static",
            "Site index",
            "Every page on actuatorlist in one list: spec sheets, market data, supply chain, guides, tools and agent docs.",
            () => siteIndexBody(allPages()),
        ),
        visual: () => siteIndexHtml(allPages()),
    },
    sub(
        "/about",
        "static",
        "About actuatorlist",
        "Who runs actuatorlist, where the actuator data comes from and how it is verified.",
        aboutBody,
        "AboutPage",
    ),
    {
        ...sub(
            CONTRIBUTORS_PATH,
            "spa",
            "Contributors",
            "The people who build actuatorlist: the maintainer and each contributor, with their affiliations and profile links.",
            contributorsBody,
            "AboutPage",
        ),
        jsonLd: () => [
            ld.webPage("AboutPage", CONTRIBUTORS_PATH, "Contributors"),
            ld.website(),
            ...CONTRIBUTORS.map(personNode),
            ld.breadcrumbs([HOME, { name: "Contributors", path: CONTRIBUTORS_PATH }]),
        ],
    },
    sub(
        "/contact",
        "static",
        "Contact actuatorlist",
        "Report wrong actuator data, contribute entries or ask about the API through GitHub.",
        contactBody,
        "ContactPage",
    ),
    sub(
        "/privacy",
        "static",
        "Privacy at actuatorlist",
        "No accounts or advertising: optional opt-in analytics, browser preferences and what happens when you visit actuatorlist.",
        privacyBody,
        "WebPage",
    ),
];

const ALIASES: Record<string, string> = { "/robot": "/robots", "/index.html": "/" };

const byPath = new Map([...STATIC_PAGES, ...HIDDEN_PAGES].map((p) => [p.path, p]));

function actuatorPage(id: string): Page | null {
    const a = getActuator(id);
    if (!a) return null;
    const path = actuatorPath(a.id);
    const title = actuatorSeoTitle(a);
    return {
        path,
        kind: "spa",
        title,
        description:
            a.id === "harmonic-drive-cha-series"
                ? "Harmonic Drive CHA hollow-shaft servo actuator family. Torque, mass and price are unspecified in this catalog; confirm model-specific data."
                : actuatorSummary(a),
        ogType: "product",
        body: () => actuatorBody(a),
        // The page above shows the figures; the full record opens on tap.
        persistent: {
            from: "\n\n## Specifications",
            label: "Specifications and catalog details",
            html: foldSections,
        },
        jsonLd: () => [
            ld.webPage("ItemPage", path, title),
            ld.product(a),
            ld.breadcrumbs([
                HOME,
                { name: "Actuators", path: "/actuators" },
                { name: categoryLabel(a.category), path: "/actuators" },
                { name: a.name, path },
            ]),
        ],
    };
}

// The page served at `pathname`, or null when there is none.
export function findPage(pathname: string): Page | null {
    const path = ALIASES[pathname] ?? pathname;
    const direct = byPath.get(path);
    if (direct) return direct;
    const m = /^\/actuators\/([^/]+)$/.exec(path);
    if (!m?.[1]) return null;
    try {
        return actuatorPage(decodeURIComponent(m[1]));
    } catch {
        return null;
    }
}

// Every indexable page, for the sitemap.
export function allPages(): Page[] {
    const actuators = [...ACTUATORS]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((a) => actuatorPage(a.id))
        .filter((p): p is Page => p !== null);
    return [...STATIC_PAGES, ...actuators];
}

// Twins that are not `<path>.md`. "/index.md" is the homepage's, as a directory
// index, so the page at /index needs a name of its own.
const MARKDOWN_PATHS: Record<string, string> = {
    "/": "/index.md",
    [PATHS.siteIndex]: PATHS.siteIndexMd,
};
const byMarkdownPath = new Map(
    Object.entries(MARKDOWN_PATHS).map(([path, twin]) => [twin, path]),
);

export function markdownPath(page: Page): string {
    return MARKDOWN_PATHS[page.path] ?? `${page.path}.md`;
}

export function pageMarkdown(page: Page): string {
    return mdDocument(
        {
            title: page.title,
            description: page.description,
            canonical: page.path,
            updatedAt: page.updatedAt,
        },
        page.body(),
    );
}

// The page a `.md` URL is the twin of.
export function findPageForMarkdown(pathname: string): Page | null {
    if (!pathname.endsWith(".md")) return null;
    return findPage(byMarkdownPath.get(pathname) ?? pathname.slice(0, -".md".length));
}
