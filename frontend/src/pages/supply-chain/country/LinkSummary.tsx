import { countryName } from "../../../../../src/country-flag";
import type { CountryRegion } from "../../../../../src/supply-chain/country-pages";
import { LINK_KIND, type LinkKind, NOT_YET_KINDS, isNotYet } from "../../../../../src/supply-chain/link-kinds";
import type { MapArc, MapArcEnd } from "../../../../../src/supply-chain/map";
import { Flag } from "../../../components/Flag";

interface Entry {
    key: string;
    out: number;
    in: number;
    // Planned and unconfirmed links, either way; not in the two counts above.
    notYet: Partial<Record<LinkKind, number>>;
    // Flag for a country, region code for a domestic partner.
    country: string | null;
    // The short code shown: "CA" for California as for Canada, told apart by
    // the flag.
    code: string;
    name: string;
}

// The links in and out of a region, one entry per partner place (a
// country, another state, or "within" the region) with counts out and in.
// Hover or focus draws that place's links on the map; a click keeps them.
export function LinkSummary({ arcs, keyOf, inside, region, regionOf, active, pinned, onHover, onPin }: {
    arcs: readonly MapArc[];
    keyOf: (a: MapArc) => string;
    inside: (end: MapArcEnd) => boolean;
    region: CountryRegion;
    regionOf: (end: MapArcEnd) => string | undefined;
    active: string | null;
    pinned: string | null;
    onHover: (key: string | null) => void;
    onPin: (key: string) => void;
}) {
    const by = new Map<string, Entry>();
    for (const a of arcs) {
        const key = keyOf(a);
        const out = inside(a.from);
        const far = out ? a.to : a.from;
        const domestic = key === "within" || !!regionOf(far);
        const name = key === "within" ? `Within ${region.name}` : domestic ? (far.admin1 ?? key) : countryName(far.hqCountry);
        const e = by.get(key) ?? { key, out: 0, in: 0, notYet: {}, country: domestic ? null : far.hqCountry, code: key === "within" ? region.code : (regionOf(far) ?? far.hqCountry), name };
        if (isNotYet(a.kind)) e.notYet[a.kind] = (e.notYet[a.kind] ?? 0) + 1;
        else if (key === "within" || out) e.out += 1;
        else e.in += 1;
        by.set(key, e);
    }
    const order = (e: Entry) => (e.key === "within" ? e.key : e.code);
    const total = (e: Entry) => NOT_YET_KINDS.reduce((n, k) => n + (e.notYet[k] ?? 0), e.out + e.in);
    const entries = [...by.values()].sort((a, b) => total(b) - total(a) || order(a).localeCompare(order(b)));
    return <div className="cp-links" role="group" aria-label={`Links in and out of ${region.name}`}>
        <span className="cp-links-label">Links</span>
        {entries.map((e) => {
            const name = e.name;
            const what = [
                e.key === "within" ? (e.out ? `${e.out} link${e.out === 1 ? "" : "s"}` : "") : [e.out ? `${e.out} out` : "", e.in ? `${e.in} in` : ""].filter(Boolean).join(", "),
                ...NOT_YET_KINDS.map((k) => (e.notYet[k] ? `${e.notYet[k]} ${LINK_KIND[k].label.toLowerCase()}` : "")),
            ].filter(Boolean).join(", ");
            return <button key={e.key} type="button" aria-pressed={pinned === e.key} className={active === e.key ? "is-active" : undefined}
                aria-label={`${name}: ${what}. Show on the map`}
                onPointerEnter={() => onHover(e.key)} onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(e.key)} onBlur={() => onHover(null)} onClick={() => onPin(e.key)}>
                {e.country ? <Flag code={e.country} decorative /> : null}
                <span>{e.code}</span>
                {e.key === "within" ? (e.out ? <i aria-hidden="true">{e.out}</i> : null) : <>
                    {e.out ? <i aria-hidden="true">→{e.out}</i> : null}
                    {e.in ? <i aria-hidden="true">←{e.in}</i> : null}
                </>}
                {NOT_YET_KINDS.map((k) => (e.notYet[k] ? <i key={k} aria-hidden="true">{e.notYet[k]} {k}</i> : null))}
            </button>;
        })}
    </div>;
}
