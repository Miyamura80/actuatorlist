import { ALTS_PATH } from "./alts/path";
import { BOM_PATH, BOM_SLUGS } from "./bom/path";
import { LIVE_COUNTRY_PAGES, countrySites, coverage } from "./country-pages";
import { admin1File } from "./map";
import { METALS, METALS_PATH } from "./metals";
import {
    INVESTOR_TYPES,
    INVESTOR_TYPE_LABEL,
    type InvestorType,
    METAL_INVESTORS,
    METAL_INVESTORS_PATH,
} from "./metals/investors";
import { METAL_STARTUPS, METAL_STARTUPS_PATH } from "./metals/startups";
import {
    POLICY_LANES,
    POLICY_LANE_LABEL,
    POLICY_MEASURES,
    POLICY_PATH,
    laneOf,
    startDate,
} from "./policy";
import { MANUFACTURING_PATH } from "./processes/path";

// /sc: the supply chain hub. One stop per atlas page in chain order, each
// with the count it holds and a thumbnail, and one card per live country page.

export const SC_PATH = "/sc";
export const SC_TITLE = "Actuator supply chain";
export const SC_LEDE =
    "From rare earth mine to finished robot: who makes what, where, and under which rules.";

// A rendered 3D poster from frontend/public/posters, or a chart drawn from
// the page's own data.
export type HubThumb =
    | { poster: string; alt: string }
    | { chart: "elements" | "investors" | "policy" };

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
            poster: "solvent-extraction-loop",
            alt: "Solvent extraction cells separating rare earths",
        },
    },
    {
        href: METAL_INVESTORS_PATH,
        label: "Metal investors",
        stage: "Capital",
        count: METAL_INVESTORS.length,
        unit: "investors",
        thumb: { chart: "investors" },
    },
    {
        href: MANUFACTURING_PATH,
        label: "Manufacturing",
        stage: "Make",
        thumb: {
            poster: "magnet-press-loop",
            alt: "Magnet powder press aligning a field",
        },
    },
    {
        href: BOM_PATH,
        label: "Bill of materials",
        stage: "Assemble",
        count: BOM_SLUGS.length,
        unit: "teardowns",
        thumb: {
            poster: "bom-optimus-linear",
            alt: "Exploded roller-screw linear actuator",
        },
    },
    {
        href: ALTS_PATH,
        label: "Alternatives",
        stage: "Replace",
        thumb: {
            poster: "axial-flux-explode",
            alt: "Exploded ferrite axial-flux motor",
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

// Investors thumbnail: how many backers of each kind.
export const INVESTOR_MIX: readonly {
    type: InvestorType;
    label: string;
    count: number;
}[] = INVESTOR_TYPES.map((type) => ({
    type,
    label: INVESTOR_TYPE_LABEL[type],
    count: METAL_INVESTORS.filter((i) => i.type === type).length,
}));

// Policy thumbnail: one dot per measure, by start year, on its lane.
export const POLICY_DOTS: readonly { lane: number; year: number }[] =
    POLICY_MEASURES.flatMap((m) => {
        const year = Number(startDate(m).slice(0, 4));
        return year ? [{ lane: POLICY_LANES.indexOf(laneOf(m)), year }] : [];
    });
// Short lane names for the thumbnail ("CN", "Other"), full names for screen readers.
export const POLICY_LANE_NAMES: readonly { short: string; full: string }[] =
    POLICY_LANES.map((l) => ({
        short: l.length > 2 ? l[0] + l.slice(1).toLowerCase() : l,
        full: POLICY_LANE_LABEL[l],
    }));
