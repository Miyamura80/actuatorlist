import { type ReactNode, useEffect, useMemo, useState } from "react";
import { sitePins } from "../../../../../src/supply-chain/map";
import { METALS_AS_OF, METALS_PATH } from "../../../../../src/supply-chain/metals";
import {
    REGION_SHADE_MAX,
    regionMapLabel,
    regionMapView,
    regionShade,
} from "../../../../../src/supply-chain/metals/region-map";
import { stageCompanies } from "../../../../../src/supply-chain/metals/region-leaders";
import {
    METAL_REGIONS,
    type MetalRegion,
    REGION_METALS,
    WORLD_EMOJI,
    metalRegionPath,
    regionMeasures,
    regionSites,
} from "../../../../../src/supply-chain/metals/regions";
import { METAL_STAGES, type MetalStage } from "../../../../../src/supply-chain/metals/stage-shares";
import type { Site } from "../../../../../src/supply-chain/sites";
import { STAGE_LABEL } from "../../../../../src/supply-chain/stages";
import { Pins } from "../../../components/maps/Pins";
import { WorldMap } from "../../../components/maps/WorldMap";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { FootnotesProvider } from "../../../components/supply-chain/footnotes";
import { SourcesSection } from "../../../components/supply-chain/SourcesSection";
import {
    type RegionMetalId,
    type RegionState,
    SITE_STATUS_FILTERS,
    type SiteStatusFilter,
    readRegionState,
    statusMatches,
    writeRegionState,
} from "./region-state";
import { CompanyGrid, KeyNumbers, PolicyList, SiteList, StageOverview } from "./RegionParts";
import "../../tools.css";
import "../../../components/supply-chain/supply-chain.css";
import "./metals.css";

// /metals/<region>: one country or bloc's place in the magnet metal chain,
// seen through three filters kept in the URL: the stage (every section
// follows it), the metal (which world share the stage cards show) and the
// site status (map and site list). Every figure is a filter over the shared
// /metals datasets and the registry.

const STATUS_LABEL: Record<SiteStatusFilter, string> = { any: "Any", operating: "Running", building: "Building", planned: "Planned" };
const METAL_LABEL: Record<RegionMetalId, string> = { nd: "Nd, Pr", dy: "Dy, Tb", co: "Co" };

function Section({ n, id, title, children, aside }: { n: string; id: string; title: string; children: ReactNode; aside?: ReactNode }) {
    return <section className="mt-sec" id={id} aria-labelledby={`${id}-h`}>
        <h2 id={`${id}-h`}><span>{n}</span>{title}{aside ? <em>{aside}</em> : null}</h2>
        {children}
    </section>;
}

function Seg<T extends string>({ label, caption, options, value, onChange, text }: {
    caption: string;
    label: string;
    options: readonly T[];
    value: T;
    onChange: (v: T) => void;
    text: (v: T) => string;
}) {
    return <span className="mt-rg-ctl">
        <span className="mt-rg-ctl-cap" aria-hidden="true">{caption}</span>
        <span className="mt-seg" role="group" aria-label={label}>
            {options.map((o) => <button key={o} type="button" aria-pressed={o === value}
                className={o === value ? "is-on" : undefined} onClick={() => onChange(o)}>{text(o)}</button>)}
        </span>
    </span>;
}

export function RegionNav({ current }: { current?: string }) {
    return <nav className="mt-rg-nav" aria-label="Metals by region">
        <a href={METALS_PATH} aria-current={current ? undefined : "page"}><span aria-hidden="true">{WORLD_EMOJI}</span> World</a>
        {METAL_REGIONS.map((r) => <a key={r.slug} href={metalRegionPath(r.slug)}
            aria-current={r.slug === current ? "page" : undefined}><span aria-hidden="true">{r.emoji}</span> {r.name}</a>)}
    </nav>;
}

// The region's sites that pass the filters, on a map framed to the region.
function RegionMap({ r, sites, selected, onSelect }: { r: MetalRegion; sites: readonly Site[]; selected: string | null; onSelect: (id: string) => void }) {
    const view = useMemo(() => regionMapView(r), [r]);
    const shade = useMemo(() => regionShade(r), [r]);
    const pins = useMemo(() => sitePins(sites), [sites]);
    return <div className="mt-rg-map">
        <WorldMap label={regionMapLabel(r)} view={view} values={shade} max={REGION_SHADE_MAX}
            legend={false} valueLabel="In region" format={() => r.name}>
            <Pins pins={pins} selectedId={selected} onSelect={(p) => onSelect(p.id)} table={`${r.name}: mines and plants`} />
        </WorldMap>
    </div>;
}

function useRegionState(r: MetalRegion) {
    const [state, setState] = useState<RegionState>(() => readRegionState(window.location.search));
    const update = (patch: Partial<RegionState>) => setState((cur) => {
        const next = { ...cur, ...patch };
        const search = writeRegionState(window.location.search, next);
        window.history.replaceState(window.history.state, "", `${metalRegionPath(r.slug)}${search}${window.location.hash}`);
        return next;
    });
    return [state, update] as const;
}

export function MetalRegionPage({ region, menuOpen = false }: { region: MetalRegion; menuOpen?: boolean }) {
    const title = `Magnet metals: ${region.name}`;
    useEffect(() => {
        const prev = document.title;
        document.title = title;
        return () => { document.title = prev; };
    }, [title]);
    const [state, update] = useRegionState(region);
    const stages: readonly MetalStage[] = state.stage === "all" ? METAL_STAGES : [state.stage];
    const allSites = useMemo(() => regionSites(region), [region]);
    const stageSites = useMemo(() => allSites.filter((s) => s.stages.some((st) => stages.includes(st as MetalStage))), [allSites, stages]);
    const sites = useMemo(() => stageSites.filter((s) => statusMatches(state.status, s.status)), [stageSites, state.status]);
    const measures = useMemo(() => regionMeasures(region).filter((m) => m.stages.some((st) => stages.includes(st as MetalStage))), [region, stages]);
    const companies = useMemo(() => new Set(stages.flatMap((s) => stageCompanies(region, s).map((c) => c.id))).size, [region, stages]);
    const pick = (id: string | null) => {
        update({ site: id });
        if (id) document.getElementById(`site-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const stageName = state.stage === "all" ? "every stage" : STAGE_LABEL[state.stage].toLowerCase();

    return <div className="tool-page mt-page">
        <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
        <FootnotesProvider>
            <main className="tool-main">
                <header className="tool-head mt-head">
                    <p className="tool-kicker"><a href={METALS_PATH}>Magnet metals</a> · as of {METALS_AS_OF}</p>
                    <h1><span aria-hidden="true">{region.emoji}</span> {region.name}</h1>
                    {region.scope ? <p className="mt-note">{region.scope}</p> : null}
                    <RegionNav current={region.slug} />
                </header>

                <div className="mt-rg-controls" role="toolbar" aria-label="View">
                    <Seg label="Stage" caption="Stage" options={["all", ...METAL_STAGES] as const} value={state.stage}
                        onChange={(stage) => update({ stage, site: null })}
                        text={(v) => (v === "all" ? "All stages" : STAGE_LABEL[v])} />
                    <Seg label="Metal for world share" caption="World share of" options={REGION_METALS.map((m) => m.id)} value={state.metal}
                        onChange={(metal) => update({ metal })} text={(v) => METAL_LABEL[v]} />
                    <Seg label="Site status" caption="Sites" options={SITE_STATUS_FILTERS} value={state.status}
                        onChange={(status) => update({ status, site: null })} text={(v) => STATUS_LABEL[v]} />
                </div>

                <KeyNumbers r={region} metal={state.metal} sites={sites} companies={companies} measures={measures.length} />

                <RegionMap r={region} sites={sites} selected={state.site} onSelect={pick} />

                <Section n="01" id="stages" title={state.stage === "all" ? "By stage" : STAGE_LABEL[state.stage]}
                    aside={state.stage === "all" ? null : <button type="button" className="mt-rg-back" onClick={() => update({ stage: "all", site: null })}>All stages</button>}>
                    <StageOverview r={region} metal={state.metal} stage={state.stage} sites={stageSites}
                        onStage={(stage) => update({ stage, site: null })} />
                </Section>

                <Section n="02" id="companies" title="Companies" aside={`${companies} at ${stageName}`}>
                    <CompanyGrid r={region} stages={stages} sites={sites} />
                </Section>

                <Section n="03" id="sites" title="Mines and plants" aside={`${sites.length} shown`}>
                    <SiteList sites={sites} selected={state.site} onSelect={pick} />
                </Section>

                <Section n="04" id="policy" title="Policy" aside={`${measures.length} at ${stageName}`}>
                    <PolicyList measures={measures} />
                    {region.countryPage ? <p className="mt-note">Gears to robots: <a href={region.countryPage}>{region.name} supply chain</a></p> : null}
                </Section>

                <SourcesSection />
            </main>
        </FootnotesProvider>
        <PublicFooter />
    </div>;
}
