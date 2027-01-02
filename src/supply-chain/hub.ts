import {
    METALS_PATH,
    METAL_INVESTORS_PATH,
    METAL_STARTUPS_PATH,
    POLICY_PATH,
} from "../paths";
import { ALTS_PATH } from "./alts/path";
import { BOM_PATH, BOM_SLUGS } from "./bom/path";
import { CNC_MAKERS, CNC_PATH, DEMAND } from "./cnc";
import { LIVE_COUNTRY_PAGES, countrySites, coverage } from "./country-pages";
import { IDIOT_PATH } from "./idiot/path";
import { admin1File } from "./map";
import { METALS } from "./metals";
import { METAL_INVESTORS } from "./metals/investors";
import { METAL_STARTUPS } from "./metals/startups";
import { POLICY_MEASURES, startDate } from "./policy";
import { MANUFACTURING_PATH } from "./processes/path";

// /sc: the supply chain hub. One stop per atlas page in chain order, each
// with the count it holds and a thumbnail, and one card per live country page.

export { SC_PATH } from "../paths";
export const SC_TITLE = "Actuator supply chain";
export const SC_LEDE =
    "From rare earth mine to finished robot: who makes what, where, and under which rules.";

// A render from frontend/public/sc-thumbs (made by frontend/scripts/hub-thumbs),
// a render with live part prices over it, or a chart of the page's own data.
export type HubThumb =
    | { render: string; alt: string; priced?: true }
    | { chart: "elements" | "policy" | "idiot" | "cnc" };

export interface HubStop {
    href: string;
    label: string;
    // Where on the chain this page sits.
    stage: string;
    count?: number;
    unit?: string;
    thumb: HubThumb;
}

export const HUB_STOPS: readonly HubStop[] = [
    {
        href: METALS_PATH,
        label: "Metals",
        stage: "Mine",
        count: METALS.length,
        unit: "magnet metals",
        thumb: { chart: "elements" },
    },
    {
        href: METAL_STARTUPS_PATH,
        label: "Metal startups",
        stage: "Entrants",
        count: METAL_STARTUPS.length,
        unit: "startups",
        thumb: {
            render: "startups-fleet",
            alt: "One rocket per startup, flying higher the more it has raised",
        },
    },
    {
        href: METAL_INVESTORS_PATH,
        label: "Metal investors",
        stage: "Capital",
        count: METAL_INVESTORS.length,
        unit: "investors",
        thumb: {
            render: "investors-hand",
            alt: "Poker hand of magnet metals beside stacks of chips",
        },
    },
    {
        href: MANUFACTURING_PATH,
        label: "Manufacturing",
        stage: "Make",
        thumb: {
            render: "making-line",
            alt: "Robot arms building motors on a conveyor",
        },
    },
    {
        href: CNC_PATH,
        label: "CNC machines",
        stage: "Machine",
        count: CNC_MAKERS.length,
        unit: "makers",
        thumb: { chart: "cnc" },
    },
    {
        href: BOM_PATH,
        label: "Bill of materials",
        stage: "Assemble",
        count: BOM_SLUGS.length,
        unit: "teardowns",
        thumb: {
            render: "bom-pedestals",
            alt: "Optimus actuator parts standing on coins stacked to their cost",
            priced: true,
        },
    },
    {
        href: IDIOT_PATH,
        label: "Idiot index",
        stage: "Question",
        thumb: { chart: "idiot" },
    },
    {
        href: ALTS_PATH,
        label: "Alternatives",
        stage: "Replace",
        thumb: {
            render: "alts-quad",
            alt: "Reluctance motor, air muscle, hydraulic cylinder and cycloidal drive",
        },
    },
    {
        href: POLICY_PATH,
        label: "Policy",
        stage: "Regulate",
        count: POLICY_MEASURES.length,
        unit: "measures",
        thumb: { chart: "policy" },
    },
];

export interface HubCountry {
    href: string;
    name: string;
    code: string;
    companies: number;
    sites: number;
    // Admin-1 outline file in frontend/public/geo, and every site as [lon, lat].
    geo: string;
    points: [number, number][];
}

export const HUB_COUNTRIES: readonly HubCountry[] = LIVE_COUNTRY_PAGES.map((p) => {
    const c = coverage(p.code);
    return {
        href: p.path,
        name: p.name,
        code: p.code,
        companies: c.companies,
        sites: c.sites,
        geo: admin1File(p.code),
        points: countrySites(p.code).map((site): [number, number] => [
            site.lon,
            site.lat,
        ]),
    };
});

// Metals thumbnail: one tile per metal.
export const HUB_ELEMENTS: readonly {
    symbol: string;
    name: string;
    light: boolean;
}[] = METALS.map((m) => ({
    symbol: m.symbol,
    name: m.name,
    light: m.class === "light",
}));

// CNC thumbnail: yearly orders, each against the highest year.
const ORDERS = DEMAND[0].points.map((p) => p.value);
export const HUB_CNC: readonly number[] = ORDERS.map((v) => v / Math.max(...ORDERS));

// Policy thumbnail: every jurisdiction with its measures' start years, most
// measures first. Multilateral deals (INTL) have no flag and sort last.
export const HUB_POLICY: readonly { code: string; years: number[] }[] = [
    ...new Set(POLICY_MEASURES.map((m) => m.jurisdiction)),
]
    .map((code) => ({
        code: code as string,
        years: POLICY_MEASURES.filter((m) => m.jurisdiction === code)
            .map((m) => Number(startDate(m).slice(0, 4)))
            .filter(Boolean),
    }))
    .sort(
        (a, b) =>
            Number(a.code === "INTL") - Number(b.code === "INTL") ||
            b.years.length - a.years.length,
    );
