import { geoPath } from "d3-geo";
import { useMemo, useState } from "react";
import { WORLD_FILE } from "../../../../../src/supply-chain/map";
import { METALS_PATH } from "../../../../../src/supply-chain/metals";
import { METAL_REGIONS, type MetalRegion, WORLD_EMOJI, metalRegionPath } from "../../../../../src/supply-chain/metals/regions";
import { topoFeatures, useTopology } from "../../../components/maps/geo";
import { worldView } from "../../../components/maps/projection";

// The region switcher on /metals and every /metals/<region> page: one chip
// per region beside a small world map of what each covers. The current
// region is lit (the whole world on /metals); hovering or focusing a chip
// previews another; a shaded country is a link to its region.

const regionOf = new Map<string, MetalRegion>();
for (const r of METAL_REGIONS) for (const c of r.countries) regionOf.set(c, r);

// Natural Earth like the site's world map, cropped to 58S-80N (no Antarctica).
function useMiniMap() {
    const topo = useTopology(WORLD_FILE["110m"]);
    return useMemo(() => {
        const view = worldView();
        const path = geoPath(view.projection);
        const top = view.projection([150, 80])?.[1] ?? 0;
        const bottom = view.projection([150, -58])?.[1] ?? view.height;
        const shapes = topo
            ? topoFeatures(topo).map((f) => ({ iso: f.properties?.iso ?? "", d: path(f) ?? "" })).filter((s) => s.d)
            : [];
        return { shapes, box: `0 ${Math.round(top)} ${view.width} ${Math.round(bottom - top)}` };
    }, [topo]);
}

// `cta`: the header also holds a call to action the picker must keep clear of.
export function RegionNav({ current, cta = false }: { current?: string; cta?: boolean }) {
    const [preview, setPreview] = useState<string | null>(null);
    const { shapes, box } = useMiniMap();
    const lit = preview ?? current ?? null;
    const go = (r: MetalRegion) => { window.location.href = metalRegionPath(r.slug); };
    return <div className={`mt-rg-picker${cta ? " has-cta" : ""}`}>
        <nav className="mt-rg-nav" aria-label="Metals by region" onMouseLeave={() => setPreview(null)}>
            <a href={METALS_PATH} aria-current={current ? undefined : "page"}
                onMouseEnter={() => setPreview(null)} onFocus={() => setPreview(null)}>
                <span aria-hidden="true">{WORLD_EMOJI}</span> World
            </a>
            {METAL_REGIONS.map((r) => <a key={r.slug} href={metalRegionPath(r.slug)}
                aria-current={r.slug === current ? "page" : undefined}
                onMouseEnter={() => setPreview(r.slug)} onFocus={() => setPreview(r.slug)} onBlur={() => setPreview(null)}>
                <span aria-hidden="true">{r.emoji}</span> {r.name}
            </a>)}
        </nav>
        {/* Decorative: the chips beside it are the controls and carry the names. */}
        <svg className="mt-rg-mini" viewBox={box} aria-hidden="true" focusable="false">
            {shapes.map((s, i) => {
                const r = regionOf.get(s.iso);
                // World (no region lit): the whole map lights, every country counts.
                const cls = lit === null ? "is-lit" : !r ? undefined : r.slug === lit ? "is-lit" : "is-region";
                return <path key={`${s.iso}-${i}`} d={s.d} className={cls}
                    onMouseEnter={r ? () => setPreview(r.slug) : undefined}
                    onMouseLeave={r ? () => setPreview(null) : undefined}
                    onClick={r ? () => go(r) : undefined} />;
            })}
        </svg>
    </div>;
}
