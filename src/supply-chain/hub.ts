import { ALTS_PATH } from "./alts/path";
import { BOM_PATH, BOM_SLUGS } from "./bom/path";
import { LIVE_COUNTRY_PAGES, coverage } from "./country-pages";
import { METALS, METALS_PATH } from "./metals";
import { METAL_INVESTORS, METAL_INVESTORS_PATH } from "./metals/investors";
import { METAL_STARTUPS, METAL_STARTUPS_PATH } from "./metals/startups";
import { POLICY_MEASURES, POLICY_PATH } from "./policy";
import { MANUFACTURING_PATH } from "./processes/path";

// /sc: the supply chain hub. One stop per atlas page in chain order, each
// with the count it holds, and one card per live country page.

export const SC_PATH = "/sc";
export const SC_TITLE = "Actuator supply chain";
export const SC_LEDE =
    "From rare earth mine to finished robot: who makes what, where, and under which rules.";

export interface HubStop {
    href: string;
    label: string;
    // Where on the chain this page sits.
    stage: string;
    count?: number;
    unit?: string;
}

export const HUB_STOPS: readonly HubStop[] = [
    {
        href: METALS_PATH,
        label: "Metals",
        stage: "Mine",
        count: METALS.length,
        unit: "magnet metals",
    },
    {
        href: METAL_STARTUPS_PATH,
        label: "Metal startups",
        stage: "Entrants",
        count: METAL_STARTUPS.length,
        unit: "startups",
    },
    {
        href: METAL_INVESTORS_PATH,
        label: "Metal investors",
        stage: "Capital",
        count: METAL_INVESTORS.length,
        unit: "investors",
    },
    { href: MANUFACTURING_PATH, label: "Manufacturing", stage: "Make" },
    {
        href: BOM_PATH,
        label: "Bill of materials",
        stage: "Assemble",
        count: BOM_SLUGS.length,
        unit: "teardowns",
    },
    { href: ALTS_PATH, label: "Alternatives", stage: "Replace" },
    {
        href: POLICY_PATH,
        label: "Policy",
        stage: "Regulate",
        count: POLICY_MEASURES.length,
        unit: "measures",
    },
];

export interface HubCountry {
    href: string;
    name: string;
    code: string;
    companies: number;
    sites: number;
}

export const HUB_COUNTRIES: readonly HubCountry[] = LIVE_COUNTRY_PAGES.map((p) => {
    const c = coverage(p.code);
    return {
        href: p.path,
        name: p.name,
        code: p.code,
        companies: c.companies,
        sites: c.sites,
    };
});
