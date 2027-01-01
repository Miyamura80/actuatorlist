import type { CountryCode } from "./countries";
import { type SupplyLink, linkKind } from "./link-kinds";
import type { MapArc, MapArcEnd, MapPin } from "./map";
import { activeLinks, companyAnchor, getCompany } from "./registry";
import { SITES, type Site } from "./sites";

// Pins and arcs read from the registry. Apart from ./map, which every map on
// the site uses, so a map without them does not load the registry.

export function sitePin(site: Site): MapPin | null {
    const company = getCompany(site.companyId);
    if (!company) return null;
    return {
        id: site.id,
        label: `${company.name} · ${site.name}`,
        company: company.name,
        admin1: site.admin1,
        segment: company.segment,
        precision: site.precision,
        country: site.country,
        companyId: site.companyId,
        kind: site.kind,
        lon: site.lon,
        lat: site.lat,
    };
}

export function sitePins(sites: readonly Site[] = SITES): MapPin[] {
    return sites.flatMap((s) => sitePin(s) ?? []);
}

function arcEnd(companyId: string): MapArcEnd | null {
    const company = getCompany(companyId);
    const at = companyAnchor(companyId);
    if (!company || !at) return null;
    return {
        id: companyId,
        label: company.name,
        country: at.country,
        hqCountry: company.hqCountry,
        ...(at.admin1 ? { admin1: at.admin1 } : {}),
        lon: at.lon,
        lat: at.lat,
    };
}

// Arcs for current supply links between companies with a mapped site. Ended
// links are history, never drawn as a live flow.
export function supplyArcs(links: readonly SupplyLink[] = activeLinks()): MapArc[] {
    return links.flatMap((l) => {
        const from = arcEnd(l.from);
        const to = arcEnd(l.to);
        if (!from || !to) return [];
        return [
            {
                id: `${l.from}--${l.to}`,
                from,
                to,
                label: l.what,
                confidence: l.confidence,
                kind: linkKind(l),
            },
        ];
    });
}

// Arcs touching a country: domestic ones plus those that leave or arrive.
export function arcsTouching(arcs: readonly MapArc[], code: CountryCode): MapArc[] {
    return arcs.filter((a) => a.from.country === code || a.to.country === code);
}
