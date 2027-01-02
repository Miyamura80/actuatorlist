// Dependency-neutral navigation shared by runtime HTML and the browser build.
import { countryFlag } from "./country-flag";
import {
    CODE_LICENSE,
    GITHUB_MARK_SVG,
    GITHUB_STAR_SVG,
    REPO_URL,
    isRepoHref,
} from "./repo-link";
import { SHORT_DOMAIN_TAIL } from "./short-domain";
import { COUNTRY_OF, LIVE_COUNTRY_PATHS } from "./supply-chain/country-pages/path";

// The site's X account, shown as an icon at the end of the header menu.
export const X_LINK = {
    href: "https://x.com/actuatorguy",
    label: "Follow on X",
};
// simple-icons X mark, viewBox 0 0 24 24.
export const X_MARK_PATH =
    "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";

// Decorative 24 × 24 outline icons for the top-level navigation and the
// Supply chain menu's Chain column.
export const HEADER_ICON_PATHS: Readonly<Record<string, string | undefined>> = {
    "/": "M8 21h8m-4-7v7M7 4h10v5c0 3-2 5-5 5s-5-2-5-5V4Zm0 2H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4",
    "/robots":
        "M12 5V2m-8 9H2m20 0h-2M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Zm4 3v2m8-2v2m-7 4h6",
    "/actuators":
        "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 3h4l.7 3 2 .9 2.7-1.6 2 3.4-2.1 2.1v2.4l2.1 2.1-2 3.4-2.7-1.6-2 .9-.7 3h-4l-.7-3-2-.9-2.7 1.6-2-3.4 2.1-2.1v-2.4L2.6 8.7l2-3.4 2.7 1.6 2-.9L10 3Z",
    "market-intel": "M3 3v18h18M7 15l4-4 4 2 5-7m-4 0h4v4",
    "supply-chain":
        "M9 15l6-6m-4 8-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m0-3 2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0",
    explore: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z",
    "/sc": "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    "/metals": "M8.5 4h7l2 7h-11l2-7ZM4 13h6l1.5 7h-9L4 13Zm10 0h6l1.5 7h-9l1.5-7Z",
    "/metals/market": "M4 20h16M6 20v-6h3v6m2 0V9h3v11m2 0V4h3v16",
    "/metals/startups":
        "M12 3c3 2 4.5 5 4.5 8.5L15 16H9l-1.5-4.5C7.5 8 9 5 12 3Zm0 5v3m-4.5.5-3 3.5v3L9 16m7.5-4.5 3 3.5v3L15 16m-3 2.5V21",
    "/metals/investors":
        "M12 4c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3ZM5 7v5c0 1.7 3 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3 3 7 3s7-1.3 7-3v-5",
    "/policy": "M4 9l8-5 8 5H4Zm2 3v5m4-5v5m4-5v5m4-5v5M4 20h16",
    "/bom": "M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1",
    "/idiot": "M3 4h18l-7 12h-4L3 4Zm7 14h4v3h-4v-3Z",
    "/manufacturing": "M3 20V9l6 4V9l6 4V4h5v16H3Zm5-3h1m4 0h1",
    "/sc/cnc": "M8 3h8v6H8V3Zm2 6h4v3l-2 3-2-3V9ZM3 21h18M5 21v-3h14v3",
    "/alts": "M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4",
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4",
};

// Header search: opens the command palette where the app is mounted, and
// falls back to the catalog list on server-only pages.
export const SEARCH_LINK = {
    href: "/actuators",
    label: "Search actuators and robots",
    title: "Search (⌘K)",
} as const;

export const PUBLIC_LINKS = [
    ["/", "Leaderboard"],
    ["/robots", "Robot types"],
    ["/actuators", "Actuators"],
] as const;

// The "Supply chain" menu. Each page appears once its path is in
// SUPPLY_CHAIN_PAGES_LIVE, so the menu grows as the atlas pages merge; with
// nothing live the menu is not rendered at all.
export const SUPPLY_CHAIN_GROUPS = [
    {
        label: "Chain",
        links: [
            ["/sc", "Overview"],
            ["/metals", "Metals"],
            ["/metals/market", "Metal market"],
            ["/metals/startups", "Metal startups"],
            ["/metals/investors", "Metal investors"],
            ["/policy", "Policy"],
            ["/bom", "Bill of materials"],
            ["/idiot", "Idiot index"],
            ["/manufacturing", "Manufacturing"],
            ["/sc/cnc", "CNC machines"],
            ["/alts", "Alternatives"],
        ],
    },
    {
        label: "Countries",
        links: [
            ["/japan", "Japan"],
            ["/china", "China"],
            ["/korea", "Korea"],
            ["/us", "United States"],
            ["/germany", "Germany"],
            ["/switzerland", "Switzerland"],
            ["/uk", "United Kingdom"],
            ["/taiwan", "Taiwan"],
            ["/canada", "Canada"],
            ["/france", "France"],
            ["/italy", "Italy"],
        ],
    },
] as const;

export const SUPPLY_CHAIN_PAGES_LIVE: ReadonlySet<string> = new Set<string>([
    "/sc",
    "/metals",
    "/metals/market",
    "/metals/startups",
    "/metals/investors",
    "/policy",
    "/manufacturing",
    "/sc/cnc",
    "/alts",
    "/bom",
    "/idiot",
    // Country pages go live when their dataset passes the coverage gate.
    ...LIVE_COUNTRY_PATHS,
]);

// The "Market intel" menu: the datasets and directories about the market
// around the catalog. Every page here is live.
export const MARKET_INTEL_GROUPS = [
    {
        label: "Data",
        links: [
            ["/market", "Market size and forecasts"],
            ["/benchmarks", "Measured benchmarks"],
            ["/heat", "Heat curves"],
            ["/prices", "Price history"],
            ["/trends", "Trends"],
            ["/patents", "Patents"],
        ],
    },
    {
        label: "Players",
        links: [
            ["/humanoids", "Humanoid joint map"],
            ["/startups", "Startups"],
            ["/investors", "Investors"],
            ["/people", "People"],
            ["/sdk", "SDKs"],
            ["/open-source", "Open-source robots"],
        ],
    },
] as const;

export interface SupplyChainMenuLink {
    href: string;
    label: string;
    live: boolean;
    // Decorative flag emoji before a country page's label.
    flag?: string;
}

export interface HeaderMenuGroup {
    label: string;
    // Key into HEADER_ICON_PATHS for the group heading.
    icon?: string;
    links: SupplyChainMenuLink[];
}

export interface HeaderMenu {
    id: string;
    label: string;
    // The label links here and a separate arrow opens the menu.
    href?: string;
    groups: HeaderMenuGroup[];
}

const FLAGS = new Map(
    Object.entries(COUNTRY_OF).map(([slug, code]) => [`/${slug}`, countryFlag(code)]),
);

// Menu groups with live links only, or every planned link (flagged) when
// previewing on /lab/supply-chain. Empty groups are dropped.
export function supplyChainMenu(
    preview = false,
    live: ReadonlySet<string> = SUPPLY_CHAIN_PAGES_LIVE,
): HeaderMenuGroup[] {
    return SUPPLY_CHAIN_GROUPS.map((g) => ({
        label: g.label,
        links: g.links
            .map(([href, label]) => ({
                href,
                label,
                live: live.has(href),
                flag: FLAGS.get(href),
            }))
            .filter((l) => preview || l.live),
    })).filter((g) => g.links.length > 0);
}

// Two header dropdowns: a "Supply chain" section with Chain and Countries
// columns, whose label links to /sc, then "Explore" (market intel). A menu with no
// links is dropped. `supplyChainPreview` lists every planned atlas page
// (/lab/supply-chain).
export function headerMenus(supplyChainPreview = false): HeaderMenu[] {
    const menus: HeaderMenu[] = [
        {
            id: "supply-chain",
            label: "Supply chain",
            href: "/sc",
            groups: supplyChainMenu(supplyChainPreview),
        },
        {
            id: "explore",
            label: "Explore",
            groups: [
                {
                    label: "Market intel",
                    icon: "market-intel",
                    links: MARKET_INTEL_GROUPS.flatMap((g) =>
                        g.links.map(([href, label]) => ({ href, label, live: true })),
                    ),
                },
            ],
        },
    ];
    return menus.filter((m) => m.groups.some((g) => g.links.length > 0));
}

const liveSupplyChain = supplyChainMenu().flatMap((g) =>
    g.links.map((l) => [l.href, l.label] as const),
);

type FooterGroup = {
    readonly label: string;
    readonly links: readonly (readonly [string, string])[];
};

// The compact footer: three short columns, always visible.
export const FOOTER_GROUPS: readonly FooterGroup[] = [
    {
        label: "Catalog",
        links: [
            ["/actuators", "Actuators"],
            ["/compare", "Compare"],
            ["/guides", "Engineering guides"],
            ["/tools/motor-torque-calculator", "Motor torque calculator"],
        ],
    },
    {
        label: "Agents",
        links: [
            ["/agents", "For AI agents"],
            ["/llms.txt", "llms.txt"],
            ["/mcp", "MCP server"],
            ["/docs/api", "API documentation"],
        ],
    },
    {
        label: "Project",
        links: [
            ["/about", "About"],
            ["/contributors", "Contributors"],
            ["/contact", "Contact"],
            [REPO_URL, "GitHub"],
        ],
    },
];

// Every other page, folded behind "All pages": still real links for crawlers
// and agents, out of the way for people.
export const FOOTER_MORE: readonly FooterGroup[] = [
    {
        label: "Catalog",
        links: [
            ...PUBLIC_LINKS.filter(([href]) => href !== "/actuators"),
            ["/guides/robot-actuator-selection", "Actuator selection"],
            ["/guides/humanoid-robot-actuators", "Humanoid actuators"],
            ["/guides/qdd-actuators", "QDD actuators"],
            ["/guides/robot-arm-motors", "Robot arm motors"],
            ["/tools/robot-arm-torque-calculator", "Arm torque calculator"],
            ["/comparisons/cubemars-ak80-9-vs-xiaomi-cybergear", "AK80-9 vs CyberGear"],
            ["/faq", "FAQ"],
        ],
    },
    {
        label: "Market intel",
        links: MARKET_INTEL_GROUPS.flatMap(
            (g): readonly (readonly [string, string])[] => g.links,
        ),
    },
    ...(liveSupplyChain.length > 0
        ? [{ label: "Supply chain", links: liveSupplyChain }]
        : []),
    {
        label: "Agents",
        links: [
            ["/agents.md", "agents.md"],
            ["/openapi.json", "OpenAPI spec"],
        ],
    },
    {
        label: "Project",
        links: [
            ["/index", "Site index"],
            ["/privacy", "Privacy"],
        ],
    },
];

export function footerMore(path?: string): readonly FooterGroup[] {
    if (path !== "/") return FOOTER_MORE;
    return FOOTER_MORE.map((group) =>
        group.label === "Catalog"
            ? {
                  ...group,
                  links: [
                      ...group.links,
                      [
                          "/actuators/dynamixel-xl330-m288-t",
                          "Dynamixel XL330-M288-T specs",
                      ],
                  ],
              }
            : group,
    );
}

// Every common footer link, visible or folded.
export const FOOTER_LINKS: readonly (readonly [string, string])[] = [
    ...FOOTER_GROUPS,
    ...FOOTER_MORE,
].flatMap((g) => g.links);

function headerIcon(item: string): string {
    const icon = HEADER_ICON_PATHS[item];
    return icon
        ? `<svg class="site-nav-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="${icon}"/></svg>`
        : "";
}

function menuHtml(menu: HeaderMenu, path: string): string {
    const current = menu.groups.some((g) => g.links.some((l) => l.href === path));
    const name = `${headerIcon(menu.id)}${menu.label}`;
    const cls = current ? ' class="is-current"' : "";
    const summary = menu.href
        ? `<summary aria-label="${menu.label} pages"></summary>`
        : `<summary${cls}>${name}</summary>`;
    const details = `<details class="site-sub" data-menu="${menu.id}">${summary}<div class="site-sub-panel">${menu.groups.map((g) => `<section${g.icon ? ` data-group="${g.icon}"` : ""}><h3>${g.icon ? headerIcon(g.icon) : ""}${g.label}</h3><div class="site-sub-links">${g.links.map((l) => `<a href="${l.href}"${path === l.href ? ' aria-current="page"' : ""}>${l.flag ? `<span aria-hidden="true">${l.flag}</span>` : headerIcon(l.href)}${l.label}</a>`).join("")}</div></section>`).join("")}</div></details>`;
    return menu.href
        ? `<div class="site-split"><a href="${menu.href}"${cls}${path === menu.href ? ' aria-current="page"' : ""}>${name}</a>${details}</div>`
        : details;
}

function footerLinksHtml(groups: readonly FooterGroup[]): string {
    return groups
        .map(
            (group) =>
                `<section><h2>${group.label}</h2>${group.links.map(([href, label]) => `<a href="${href}">${isRepoHref(href) ? GITHUB_MARK_SVG : ""}${label}</a>`).join("")}</section>`,
        )
        .join("");
}

export function publicHeader(path: string): string {
    const sourceLink = `<a href="${CODE_LICENSE.href}" class="open-source-link">${GITHUB_MARK_SVG}${GITHUB_STAR_SVG}${CODE_LICENSE.label}</a>`;
    const xLink = `<a href="${X_LINK.href}" class="site-x" aria-label="${X_LINK.label}" title="${X_LINK.label}"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="${X_MARK_PATH}"></path></svg></a>`;
    return `<header class="site-header"><a href="/" class="site-brand" aria-label="actuatorlist home"><span><b>actu</b><span class="site-brand-tail" data-short="${SHORT_DOMAIN_TAIL}"><b>ator</b>list.com</span></span><span class="site-stage">beta</span></a>${sourceLink}<a href="${SEARCH_LINK.href}" class="site-search" aria-label="${SEARCH_LINK.label}" title="${SEARCH_LINK.title}">${headerIcon("search")}</a><details class="site-menu"><summary aria-label="Menu" aria-controls="public-navigation"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg></summary><nav id="public-navigation" aria-label="Site">${PUBLIC_LINKS.map(([href, label]) => `<a href="${href}"${path === href ? ' aria-current="page"' : ""}>${headerIcon(href)}${label}</a>`).join("")}${headerMenus()
        .map((m) => menuHtml(m, path))
        .join("")}${xLink}</nav></details></header>`;
}

export function publicFooter(path?: string): string {
    return `<footer class="site-footer"><nav aria-label="Footer">${footerLinksHtml(FOOTER_GROUPS)}<details class="site-footer-more"><summary>All pages</summary><div class="site-footer-more-body">${footerLinksHtml(footerMore(path))}</div></details></nav></footer>`;
}
