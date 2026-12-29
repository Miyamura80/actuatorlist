import { SUPPLY_CHAIN_PAGES_LIVE } from "../../public-navigation";
import { COMPANIES, type Company } from "../companies";
import { ALT_COMPANIES } from "../companies/alts";
import type { CountryCode } from "../countries";
import { COUNTRY_PAGE } from "../map";
import { sitesOf } from "../registry";
import type { MetalId } from "./elements";
import type { MetalStage } from "./stage-shares";

// Companies outside China that work a metal stage, from the registry's stage
// tags. Only the rare earths: the registry tracks no cobalt miners or refiners,
// so cobalt gets no list rather than a list of rare earth firms. Makers of
// rare-earth-free magnets (Niron's iron nitride) are left out too.

// The tags are by stage, not by element. Miners dig every rare earth at once,
// so all of them count for samarium; past the mine only the companies whose
// own record shows a samarium product, made or planned, do.

const RARE_EARTHS: ReadonlySet<MetalId> = new Set(["nd", "pr", "dy", "tb", "sm"]);
const SAMARIUM: Record<Exclude<MetalStage, "mining">, ReadonlySet<string>> = {
    separation: new Set(["energy-fuels", "lynas", "mp-materials", "solvay", "ucore"]),
    "metal-alloy": new Set([
        "electron-energy",
        "less-common-metals",
        "ls-eco-energy",
        "santoku",
    ]),
    magnet: new Set([
        "arnold-magnetic",
        "electron-energy",
        "irel",
        "shin-etsu-chemical",
        "vac",
    ]),
};
const RARE_EARTH_FREE: ReadonlySet<string> = new Set(ALT_COMPANIES.map((c) => c.id));

export function buildersOutsideChina(metal: MetalId, stage: MetalStage): Company[] {
    if (!RARE_EARTHS.has(metal)) return [];
    const only = metal === "sm" && stage !== "mining" ? SAMARIUM[stage] : undefined;
    return COMPANIES.filter(
        (c) =>
            (!only || only.has(c.id)) &&
            c.hqCountry !== "CN" &&
            !RARE_EARTH_FREE.has(c.id) &&
            c.stages.includes(stage),
    ).sort(
        (a, b) =>
            a.hqCountry.localeCompare(b.hqCountry) || a.name.localeCompare(b.name),
    );
}

function livePage(code: CountryCode): string | undefined {
    const page = COUNTRY_PAGE[code];
    return page && SUPPLY_CHAIN_PAGES_LIVE.has(page) ? page : undefined;
}

// Where a company's drawer opens: its home country page, else the first live
// country page where it has a site (VAC on /us, Lynas on /japan).
export function companyPageHref(c: Company): string | undefined {
    const page =
        livePage(c.hqCountry) ??
        sitesOf(c.id)
            .map((s) => livePage(s.country))
            .find(Boolean);
    return page ? `${page}?company=${encodeURIComponent(c.id)}` : undefined;
}
