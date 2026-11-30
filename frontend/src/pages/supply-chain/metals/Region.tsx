import { type ReactNode, useEffect, useMemo } from "react";
import { countryName } from "../../../../../src/country-flag";
import { formatValue, percent } from "../../../../../src/supply-chain/format";
import { METALS_AS_OF, METALS_PATH } from "../../../../../src/supply-chain/metals";
import { companyPageHref } from "../../../../../src/supply-chain/metals/builders";
import {
    REGION_SHADE_MAX,
    regionMapLabel,
    regionMapView,
    regionPins,
    regionShade,
} from "../../../../../src/supply-chain/metals/region-map";
import {
    METAL_REGIONS,
    type MetalRegion,
    REGION_METALS,
    type RegionShare,
    metalRegionPath,
    regionMeasures,
    regionReserves,
    regionShare,
    regionSites,
} from "../../../../../src/supply-chain/metals/regions";
import type { ReserveCommodity } from "../../../../../src/supply-chain/metals/reserves";
import { leaderAmountText, leaderCompanyIds, regionLeaders, stageCompanies } from "../../../../../src/supply-chain/metals/region-leaders";
import { METAL_STAGES, type MetalStage } from "../../../../../src/supply-chain/metals/stage-shares";
import { MEASURE_STATUS_LABEL } from "../../../../../src/supply-chain/policy";
import { getCompany } from "../../../../../src/supply-chain/registry";
import type { Sourced } from "../../../../../src/supply-chain/sourced";
import { STAGE_LABEL } from "../../../../../src/supply-chain/stages";
import { Flag } from "../../../components/Flag";
import { Pins } from "../../../components/maps/Pins";
import { WorldMap } from "../../../components/maps/WorldMap";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { FootnotesProvider } from "../../../components/supply-chain/footnotes";
import { SourcesSection } from "../../../components/supply-chain/SourcesSection";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { WaffleGrid, type WaffleKeys } from "../../../components/supply-chain/WaffleGrid";
import "../../tools.css";
import "../../../components/supply-chain/supply-chain.css";
import "./metals.css";

// /metals/<region>: one country or bloc's place in the magnet metal chain.
// Every figure is a filter over the shared /metals datasets and the registry.

const tons = (s: Sourced<number>) => formatValue(s.value, "t");
const isMetalStage = (s: string) => (METAL_STAGES as readonly string[]).includes(s);

function Section({ n, id, title, children }: { n: string; id: string; title: string; children: ReactNode }) {
    return <section className="mt-sec" id={id} aria-labelledby={`${id}-h`}>
        <h2 id={`${id}-h`}><span>{n}</span>{title}</h2>
        {children}
    </section>;
}

function ShareCell({ s }: { s: RegionShare }) {
    if (s.kind === "gap") return <span className="mt-rg-none">no split</span>;
    if (s.kind === "unnamed")
        return <span className="mt-rg-none" title={`Not named in the source; countries it does not name hold ${percent(s.other)}`}>
            not named<FootnoteRef sources={s.sources} asOf={s.asOf} confidence="estimated" />
        </span>;
    return <span className="mt-rg-share">
        <b>{s.estimated ? "~" : ""}{percent(s.share)}</b>
        <FootnoteRef sources={s.sources} asOf={s.asOf} confidence={s.estimated ? "estimated" : "reported"} />
        <i aria-hidden="true"><i style={{ width: `${Math.max(1, s.share * 100)}%` }} /></i>
    </span>;
}

function Shares({ r }: { r: MetalRegion }) {
    return <div className="mt-rg-table" role="table" aria-label={`${r.name}: share of world supply by stage`}>
        <div role="row" className="mt-rg-row is-head">
            <span role="columnheader" />
            {METAL_STAGES.map((s) => <span role="columnheader" key={s}>{STAGE_LABEL[s]}</span>)}
        </div>
        {REGION_METALS.map((m) => <div role="row" className="mt-rg-row" key={m.id}>
            <span role="rowheader">{m.label}</span>
            {METAL_STAGES.map((s) => <span role="cell" key={s}>
                {m.id === "co" && s !== "mining" ? <span className="mt-rg-none">n/a</span> : <ShareCell s={regionShare(r, m.id, s)} />}
            </span>)}
        </div>)}
    </div>;
}

function ReserveList({ r, commodity, label }: { r: MetalRegion; commodity: ReserveCommodity; label: string }) {
    const rows = regionReserves(r, commodity);
    return <div className="mt-rg-res">
        <h3>{label}</h3>
        {rows.length === 0 ? <p className="mt-note">USGS lists no mine production or reserves here.</p> :
            <table>
                <thead><tr><th>Country</th><th>Mined 2025</th><th>Reserves</th></tr></thead>
                <tbody>{rows.map((row) => <tr key={row.country}>
                    <td><Flag code={row.country} decorative /> {countryName(row.country)}</td>
                    <td><SourcedValue value={row.production2025} format={tons} /></td>
                    <td>{row.reserves ? <SourcedValue value={row.reserves} format={tons} /> : "NA"}</td>
                </tr>)}</tbody>
            </table>}
    </div>;
}

function CompanyName({ id }: { id: string }) {
    const c = getCompany(id);
    if (!c) return <>{id}</>;
    const href = companyPageHref(c);
    const body = <><Flag code={c.hqCountry} decorative />{c.name}</>;
    return href ? <a className="mt-co" href={href}>{body}</a> : <span className="mt-co">{body}</span>;
}

// Company colours, fixed per company across every region and stage.
const COMPANY_PALETTE = ["#4dabf7", "#ff922b", "#f783ac", "#ffd43b", "#9775fa", "#38d9a9", "#a9e34b", "#e599f7"];
const LEADER_IDS = [...new Set(leaderCompanyIds())];
const COMPANY_KEYS: WaffleKeys = {
    name: (id) => getCompany(id)?.name ?? id,
    color: (id) => COMPANY_PALETTE[Math.max(0, LEADER_IDS.indexOf(id)) % COMPANY_PALETTE.length] ?? "#8b95a1",
    mark: (id) => <span className="mt-rg-key">{getCompany(id)?.name ?? id}</span>,
};

// One stage of the region as 100 cells of company share, as /metals draws
// country share: or, where no source splits the stage by company, what is
// known in words.
function LeaderStage({ r, stage }: { r: MetalRegion; stage: MetalStage }) {
    const l = regionLeaders(r, stage);
    const label = STAGE_LABEL[stage];
    if (l.kind === "table" && l.ranked) {
        const shares: Record<string, number> = Object.fromEntries(l.rows.map((row) => [row.companyId, row.share]));
        const named = l.rows.reduce((t, row) => t + row.share, 0);
        if (named < 1) shares.other = 1 - named;
        const top = l.rows[0];
        const est = l.of === "region" && l.total?.confidence === "estimated" ? "~" : "";
        const cite = l.total ?? top?.amount;
        return <div className="mt-stage" data-stage={stage}>
            {top ? <p className="mt-top mt-rg-top"><span>{getCompany(top.companyId)?.name}</span> <b>{est}{percent(top.share)}</b></p> : null}
            <WaffleGrid keys={COMPANY_KEYS} rows={[{
                id: stage,
                label,
                shares,
                ...(cite ? { source: cite } : {}),
            }]} />
            <p className="mt-note mt-rg-basis">
                {l.basis}, share of {l.of === "region" ? r.name : "those listed"}:{" "}
                {l.rows.map((row, i) => <span key={row.companyId}>{i ? "; " : ""}{getCompany(row.companyId)?.name}{" "}
                    <SourcedValue value={row.amount} format={leaderAmountText} /></span>)}
                {l.note ? `. ${l.note}` : ""}
            </p>
        </div>;
    }
    const text = l.kind === "table"
        ? <>{l.rows.map((row) => <span key={row.companyId}>{getCompany(row.companyId)?.name}, {l.basis}: <SourcedValue value={row.amount} format={leaderAmountText} />. </span>)}{l.note}</>
        : l.kind === "single"
            ? <>Only one company tracked here: <CompanyName id={l.companyId} /></>
            : l.tracked > 1 ? `No company split yet; ${l.tracked} companies tracked.` : "No company tracked here.";
    return <figure className="mt-gap" data-stage={stage}>
        <figcaption>{label}</figcaption>
        <p>{text}</p>
    </figure>;
}

function Leaders({ r }: { r: MetalRegion }) {
    return <div className="mt-stages is-chain mt-rg-leaders">
        {METAL_STAGES.map((s) => <LeaderStage key={s} r={r} stage={s} />)}
    </div>;
}

function Companies({ r }: { r: MetalRegion }) {
    return <div className="mt-rg-cos">
        {METAL_STAGES.map((s) => {
            const cs = stageCompanies(r, s);
            return <div key={s}>
                <h3>{STAGE_LABEL[s]} <span>{cs.length}</span></h3>
                {cs.length === 0 ? <p className="mt-note">None tracked</p> :
                    <ul>{cs.map((c) => <li key={c.id}><CompanyName id={c.id} /></li>)}</ul>}
            </div>;
        })}
    </div>;
}

function Sites({ r }: { r: MetalRegion }) {
    const list = regionSites(r);
    if (list.length === 0) return <p className="mt-note">None tracked yet.</p>;
    return <div className="mt-rg-scroll"><table className="mt-rg-sites">
        <thead><tr><th>Site</th><th>Company</th><th>Where</th><th>Stage</th><th>Status</th></tr></thead>
        <tbody>{list.map((s) => <tr key={s.id}>
            <td>{s.name}<FootnoteRef sources={s.sources} asOf="2026" confidence="reported" /></td>
            <td><CompanyName id={s.companyId} /></td>
            <td><Flag code={s.country} decorative /> {s.admin1 ?? countryName(s.country)}</td>
            <td>{s.stages.filter(isMetalStage).map((st) => STAGE_LABEL[st]).join(", ")}</td>
            <td>{s.status ?? ""}</td>
        </tr>)}</tbody>
    </table></div>;
}

function Policy({ r }: { r: MetalRegion }) {
    const ms = regionMeasures(r);
    if (ms.length === 0) return <p className="mt-note">No measures tracked yet.</p>;
    return <ul className="mt-rg-policy">
        {ms.map((m) => <li key={m.id}>
            <a href={`/policy#measure=${m.id}`}>{m.title}</a>
            <span>{MEASURE_STATUS_LABEL[m.status]}</span>
        </li>)}
    </ul>;
}

// The region's mines and plants on a map framed to it, member countries
// shaded. Same frame as the server-rendered picture.
function RegionMap({ r }: { r: MetalRegion }) {
    const view = useMemo(() => regionMapView(r), [r]);
    const shade = useMemo(() => regionShade(r), [r]);
    const pins = useMemo(() => regionPins(r), [r]);
    return <div className="mt-rg-map">
        <WorldMap label={regionMapLabel(r)} view={view} values={shade} max={REGION_SHADE_MAX}
            legend={false} valueLabel="In region" format={() => r.name}>
            <Pins pins={pins} table={`${r.name}: mines and plants`} />
        </WorldMap>
    </div>;
}

export function RegionNav({ current }: { current?: string }) {
    return <nav className="mt-rg-nav" aria-label="Metals by region">
        <a href={METALS_PATH} aria-current={current ? undefined : "page"}>World</a>
        {METAL_REGIONS.map((r) => <a key={r.slug} href={metalRegionPath(r.slug)}
            aria-current={r.slug === current ? "page" : undefined}>{r.name}</a>)}
    </nav>;
}

export function MetalRegionPage({ region, menuOpen = false }: { region: MetalRegion; menuOpen?: boolean }) {
    const title = `Magnet metals: ${region.name}`;
    useEffect(() => {
        const prev = document.title;
        document.title = title;
        return () => { document.title = prev; };
    }, [title]);
    return <div className="tool-page mt-page">
        <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
        <FootnotesProvider>
            <main className="tool-main">
                <header className="tool-head mt-head">
                    <p className="tool-kicker"><a href={METALS_PATH}>Magnet metals</a> · as of {METALS_AS_OF}</p>
                    <h1>{region.name}</h1>
                    <p className="tool-lede">Share of world supply, mines and reserves, the companies and plants, and the policy.</p>
                    {region.scope ? <p className="mt-note">{region.scope}</p> : null}
                    <RegionNav current={region.slug} />
                </header>

                <RegionMap r={region} />

                <Section n="01" id="share" title="Share of world supply">
                    <Shares r={region} />
                    <p className="mt-note">Most sources split a stage only into China and the rest, so other regions are often not named.</p>
                </Section>

                <Section n="02" id="reserves" title="Mine output and reserves">
                    <div className="mt-rg-res-grid">
                        <ReserveList r={region} commodity="ree" label="Rare earths, t REO" />
                        <ReserveList r={region} commodity="co" label="Cobalt, t Co" />
                    </div>
                </Section>

                <Section n="03" id="companies" title="Who leads, by stage">
                    <Leaders r={region} />
                    <h3 className="mt-rg-sub">Every company tracked here</h3>
                    <Companies r={region} />
                </Section>

                <Section n="04" id="sites" title="Mines and plants">
                    <Sites r={region} />
                </Section>

                <Section n="05" id="policy" title="Policy">
                    <Policy r={region} />
                    {region.countryPage ? <p className="mt-note">Gears to robots: <a href={region.countryPage}>{region.name} supply chain</a></p> : null}
                </Section>

                <SourcesSection />
            </main>
        </FootnotesProvider>
        <PublicFooter />
    </div>;
}
