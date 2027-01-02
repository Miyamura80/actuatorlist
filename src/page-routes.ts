import { MARKET_PATH } from "./market/path";
import { PATENTS_PATH } from "./patents/path";
// Which page of the app a path shows. The browser loads that page's code, the
// server preloads it (src/server/agent/html/page-chunks.ts) and a hovered link
// prefetches it (frontend/src/lib/prefetch.ts), so all three read this table.
// It must stay free of data: every page loads it.
import {
    ARM_TORQUE_PATH,
    BENCHMARKS_PATH,
    CNC_PATH,
    CONTRIBUTORS_PATH,
    HEAT_PATH,
    HUMANOIDS_PATH,
    HUMANOID_GUIDE_PATH,
    INVESTORS_PATH,
    LAB_PATH,
    METALS_PATH,
    METAL_INVESTORS_ALIAS,
    METAL_INVESTORS_PATH,
    METAL_MARKET_PATH,
    METAL_STARTUPS_PATH,
    MOTOR_TORQUE_PATH,
    OPEN_SOURCE_PATH,
    PEOPLE_PATH,
    POLICY_PATH,
    PRICES_PATH,
    SC_PATH,
    SDK_PATH,
    STARTUPS_PATH,
    TRENDS_PATH,
} from "./paths";
import { ALTS_PATH } from "./supply-chain/alts/path";
import { BOM_PATH } from "./supply-chain/bom/path";
import { LIVE_COUNTRY_PATHS } from "./supply-chain/country-pages/path";
import { IDIOT_PATH } from "./supply-chain/idiot/path";
import { MANUFACTURING_PATH } from "./supply-chain/processes/path";

const BY_PATH = {
    "/": "home",
    "/index.html": "home",
    "/robots": "robots",
    "/robot": "robots",
    "/actuators": "actuators",
    "/compare": "compare",
    "/agents": "agents",
    [ARM_TORQUE_PATH]: "armTorque",
    [MOTOR_TORQUE_PATH]: "motorTorque",
    [HUMANOID_GUIDE_PATH]: "humanoidGuide",
    [STARTUPS_PATH]: "startups",
    [INVESTORS_PATH]: "investors",
    [HUMANOIDS_PATH]: "humanoids",
    [CONTRIBUTORS_PATH]: "contributors",
    [PEOPLE_PATH]: "people",
    [OPEN_SOURCE_PATH]: "openSource",
    [SDK_PATH]: "sdk",
    [TRENDS_PATH]: "trends",
    [MARKET_PATH]: "market",
    [PRICES_PATH]: "prices",
    [PATENTS_PATH]: "patents",
    [BENCHMARKS_PATH]: "benchmarks",
    [HEAT_PATH]: "heat",
    [SC_PATH]: "hub",
    [CNC_PATH]: "cnc",
    [LAB_PATH]: "lab",
    [POLICY_PATH]: "policy",
    [METALS_PATH]: "metals",
    [METAL_MARKET_PATH]: "metalMarket",
    [METAL_STARTUPS_PATH]: "metalStartups",
    [METAL_INVESTORS_PATH]: "metalInvestors",
    [METAL_INVESTORS_ALIAS]: "metalInvestors",
    [MANUFACTURING_PATH]: "manufacturing",
    [BOM_PATH]: "bom",
    [IDIOT_PATH]: "idiot",
    [ALTS_PATH]: "alts",
} as const;

export type PageKey =
    | (typeof BY_PATH)[keyof typeof BY_PATH]
    | "actuator"
    | "country"
    | "metalRegion";

const PAGES = new Map<string, PageKey>([
    ...(Object.entries(BY_PATH) as [string, PageKey][]),
    ...LIVE_COUNTRY_PATHS.map((path): [string, PageKey] => [path, "country"]),
]);

// Every page with a path of its own; the build draws each one (frontend/scripts/prerender.tsx).
export const PAGE_PATHS: readonly string[] = [...PAGES.keys()];

// Null when the path is not a page of the app (a server-rendered page, a file).
export function pageKeyOf(path: string): PageKey | null {
    const page = PAGES.get(path);
    if (page) return page;
    // One segment below the parent; `.md` is the Markdown twin.
    const under = (parent: string) =>
        new RegExp(`^${parent}/[^/]+$`).test(path) && !path.endsWith(".md");
    if (under("/actuators")) return "actuator";
    if (under(BOM_PATH)) return "bom";
    return under(METALS_PATH) ? "metalRegion" : null;
}
