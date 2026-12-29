import { DOCS_DESCRIPTION, DOCS_TITLE } from "@/api/docs/content";
import { CODE_LICENSE, DATA_LICENSE } from "../../site";
import { PATHS, RATE_LIMIT_PER_MINUTE } from "../links";

// Documents that are not HTML pages of the registry but are worth crawling:
// they join the pages in the sitemap and on /index. The titles and
// descriptions of the standalone agent documents come from here too.

export interface SiteEntry {
    path: string;
    title: string;
    description: string;
}

export const AGENTS_MD: SiteEntry = {
    path: PATHS.agentsMd,
    title: "actuatorlist for AI agents",
    description:
        "Connect an AI agent to actuatorlist: MCP server, REST API, markdown twins and llms.txt. No key needed.",
};

export const AUTH_MD: SiteEntry = {
    path: PATHS.authMd,
    title: "actuatorlist auth.md",
    description:
        "No credentials needed: anonymous, read-only access to the REST API and MCP server.",
};

export const PRICING_MD: SiteEntry = {
    path: PATHS.pricingMd,
    title: "actuatorlist pricing",
    description: `actuatorlist is free: one plan, no keys, ${RATE_LIMIT_PER_MINUTE} requests per minute per IP, ${CODE_LICENSE.spdx} code and ${DATA_LICENSE.name} data.`,
};

export const SITE_DOCUMENTS: readonly SiteEntry[] = [
    { path: PATHS.apiDocs, title: DOCS_TITLE, description: DOCS_DESCRIPTION },
    {
        path: PATHS.llms,
        title: "llms.txt",
        description:
            "Index for language models: when to use the catalog, how to call it and every markdown page.",
    },
    {
        path: PATHS.llmsFull,
        title: "llms-full.txt",
        description: "The whole catalog as text in one fetch.",
    },
    AGENTS_MD,
    AUTH_MD,
    PRICING_MD,
];
