import { type ReactNode, useState } from "react";
import { countryName } from "../../../../../src/country-flag";
import { finePercent, formatValue, percent } from "../../../../../src/supply-chain/format";
import type { Company } from "../../../../../src/supply-chain/companies";
import { companyPageHref } from "../../../../../src/supply-chain/metals/builders";
import {
    leaderAmountText,
    leaderCompanyIds,
    regionLeaders,
    stageCompanies,
} from "../../../../../src/supply-chain/metals/region-leaders";
import { type MetalRegion, type RegionShare, regionReserves, regionShare } from "../../../../../src/supply-chain/metals/regions";
import { METAL_STAGES, type MetalStage, chartSplit, metalStageLabel, stageEntry } from "../../../../../src/supply-chain/metals/stage-shares";
import { MEASURE_STATUS_LABEL, MEASURE_TYPE_LABEL, type PolicyMeasure } from "../../../../../src/supply-chain/policy";
import { getCompany } from "../../../../../src/supply-chain/registry";
import type { Site } from "../../../../../src/supply-chain/sites";
import type { Sourced } from "../../../../../src/supply-chain/sourced";
import { STAGE_LABEL } from "../../../../../src/supply-chain/stages";
import { Flag } from "../../../components/Flag";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { WaffleGrid, type WaffleKeys, waffleCells } from "../../../components/supply-chain/WaffleGrid";
import type { RegionMetalId } from "./region-state";

// The pieces of /metals/<region>: key numbers, the stage overview (one card
// per stage, or one stage in depth), the company-by-stage grid, the site list
// and the policy list. Every one takes the filters from the page.

const tons = (s: Sourced<number>) => formatValue(s.value, "t");
const isMetalStage = (s: string): s is MetalStage => (METAL_STAGES as readonly string[]).includes(s);
const SHORT_STAGE: Record<MetalStage, string> = { mining: "Mine", separation: "Sep", "metal-alloy": "Metal", magnet: "Magnet" };

export function CompanyName({ id }: { id: string }) {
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

// Up to `shown` items, the rest behind one button (a short tail just shows).
function useFold<T>(items: readonly T[], shown: number, noun: string) {
    const [open, setOpen] = useState(false);
    const folds = items.length > shown + 2;
    const visible = folds && !open ? items.slice(0, shown) : items;
    const toggle = folds
        ? <button type="button" className="mt-rg-more" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Show fewer" : `Show ${items.length - shown} more ${noun}`}
        </button>
        : null;
    return { visible, toggle };
}

// --- Key numbers ------------------------------------------------------------

export function KeyNumbers({ r, metal, sites, companies, measures }: { r: MetalRegion; metal: RegionMetalId; sites: readonly Site[]; companies: number; measures: number }) {
    const ree = regionReserves(r, "ree");
    const mine = metal === "co" ? regionReserves(r, "co") : ree;
    const mined = mine.reduce((t, row) => t + row.production2025.value, 0);
    const operating = sites.filter((s) => (s.status ?? "operating") === "operating").length;
    const stats: [string, string][] = [
        [metal === "co" ? "Cobalt mined 2025" : "Rare earths mined 2025", mine.length ? `${formatValue(mined, "t")}${metal === "co" ? "" : " REO"}` : "none"],
        ["Sites", `${sites.length}${sites.length ? ` · ${operating} running` : ""}`],
        ["Companies", String(companies)],
        ["Measures", String(measures)],
    ];
    const rows = [...ree, ...regionReserves(r, "co")];
    return <>
        <dl className="mt-rg-stats">
            {stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        {rows.length ? <details className="mt-rg-res">
            <summary>Mine output and reserves by country</summary>
            <table>
                <thead><tr><th>Country</th><th>Metal</th><th>Mined 2025</th><th>Reserves</th></tr></thead>
                <tbody>{rows.map((row, i) => <tr key={`${row.country}-${i}`}>
                    <td><Flag code={row.country} decorative /> {countryName(row.country)}</td>
                    <td>{i >= ree.length ? "Cobalt" : "Rare earths"}</td>
                    <td><SourcedValue value={row.production2025} format={tons} /></td>
                    <td>{row.reserves ? <SourcedValue value={row.reserves} format={tons} /> : "NA"}</td>
                </tr>)}</tbody>
            </table>
        </details> : null}
    </>;
}

// --- Stage overview ---------------------------------------------------------

function shareText(s: RegionShare): string {
    if (s.kind === "gap") return "no split";
    if (s.kind === "unnamed") return "not named";
    if (s.kind === "unlisted") return "none listed";
    if (s.kind === "unknown") return "unknown";
    return `${s.estimated ? "~" : ""}${finePercent(s.share)}`;
}

function leaderText(r: MetalRegion, stage: MetalStage): string {
    const l = regionLeaders(r, stage);
    if (l.kind === "single") return `${getCompany(l.companyId)?.name ?? l.companyId} only`;
    if (l.kind === "none") return l.tracked ? "no company split" : "none tracked";
    const top = l.rows[0];
    if (!top) return "no company split";
    const name = getCompany(top.companyId)?.name ?? top.companyId;
    return l.ranked ? `${name} ${percent(top.share)}` : `${name} ${leaderAmountText(top.amount)}`;
}

// The registry's companies are rare earth ones, whichever metal is picked.
const NO_COBALT_COMPANIES = "The companies tracked here work rare earths, not cobalt.";

// The world split for one stage as 100 cells, the region's own cells lit.
// Where the source does not name the region, the unattributed rest is
// outlined instead: the region is somewhere inside it. A named share that the
// split folds into the rest lights its cells there.
function RegionWaffle({ r, metal, stage, share }: { r: MetalRegion; metal: RegionMetalId; stage: MetalStage; share: RegionShare }) {
    const e = stageEntry(metal, stage);
    if (e.kind === "gap") return <span className="mt-rg-mw is-empty" aria-hidden="true" />;
    const parts = waffleCells(chartSplit(e.shares).value);
    const own = parts.reduce((t, p) => t + (r.countries.includes(p.key) ? p.cells : 0), 0);
    const folded = share.kind === "named" ? Math.round(share.share * 100) - own : 0;
    const tone = (key: string, i: number) => {
        if (r.countries.includes(key) || (key === "other" && i < folded)) return "is-region";
        return share.kind === "unnamed" && key === "other" ? "is-maybe" : undefined;
    };
    return <span className="mt-rg-mw" aria-hidden="true">
        {parts.flatMap((p) => Array.from({ length: p.cells }, (_, i) => <i key={`${p.key}-${i}`} className={tone(p.key, i)} />))}
    </span>;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// What the card says under its waffle about where the region sits.
function placeText(r: MetalRegion, share: RegionShare): string {
    if (share.kind === "gap") return "No country split";
    if (share.kind === "unlisted") return "No output listed by the source";
    if (share.kind === "unknown") return "May have output; the source could not estimate it";
    if (share.kind === "unnamed") return `${r.name} sits in the ${percent(share.other)} no source splits`;
    return `${r.name} ${share.estimated ? "~" : ""}${finePercent(share.share)} of world`;
}

// All four stages as cards; a card opens that stage.
function StageCards({ r, metal, sites, onStage }: { r: MetalRegion; metal: RegionMetalId; sites: readonly Site[]; onStage: (s: MetalStage) => void }) {
    return <div className="mt-rg-cards">
        {METAL_STAGES.map((s) => {
            const share = regionShare(r, metal, s);
            const n = sites.filter((x) => x.stages.includes(s)).length;
            return <button key={s} type="button" className="mt-rg-card" onClick={() => onStage(s)}>
                <span className="mt-rg-card-stage">{metalStageLabel(metal, s)}</span>
                <b className={share.kind === "named" ? undefined : "is-none"}>{shareText(share)}</b>
                <RegionWaffle r={r} metal={metal} stage={s} share={share} />
                <span className="mt-rg-card-of">{placeText(r, share)}</span>
                <span className="mt-rg-card-lead">{metal === "co" ? "no cobalt companies tracked" : leaderText(r, s)}</span>
                <span className="mt-rg-card-n">{metal === "co" ? null : `${plural(stageCompanies(r, s).length, "company", "companies")} · ${plural(n, "site", "sites")}`}</span>
            </button>;
        })}
    </div>;
}

// One stage: the world split by country beside the region split by company.
function StageFocus({ r, metal, stage }: { r: MetalRegion; metal: RegionMetalId; stage: MetalStage }) {
    const world = stageEntry(metal, stage);
    const share = regionShare(r, metal, stage);
    const drawn = world.kind === "shares" ? chartSplit(world.shares) : null;
    const l = regionLeaders(r, stage);
    let region: ReactNode;
    if (metal === "co") {
        region = <figure className="mt-gap"><figcaption><span aria-hidden="true">{r.emoji}</span> {r.name}, by company</figcaption><p>{NO_COBALT_COMPANIES}</p></figure>;
    } else if (l.kind === "table" && l.ranked) {
        const shares: Record<string, number> = Object.fromEntries(l.rows.map((row) => [row.companyId, row.share]));
        const named = l.rows.reduce((t, row) => t + row.share, 0);
        if (named < 1) shares.other = 1 - named;
        const cite = l.total ?? l.rows[0]?.amount;
        region = <>
            <WaffleGrid keys={COMPANY_KEYS} rows={[{ id: stage, label: `${r.emoji} ${r.name}, by company`, shares, ...(cite ? { source: cite } : {}) }]} />
            <p className="mt-note mt-rg-basis">{l.basis}, share of {l.of === "region" ? r.name : "those listed"}:{" "}
                {l.rows.map((row, i) => <span key={row.companyId}>{i ? "; " : ""}{getCompany(row.companyId)?.name}{" "}
                    <SourcedValue value={row.amount} format={leaderAmountText} /></span>)}.{l.note ? ` ${l.note}` : ""}</p>
        </>;
    } else {
        const text = l.kind === "table"
            ? <>{l.rows.map((row) => <span key={row.companyId}>{getCompany(row.companyId)?.name}, {l.basis}: <SourcedValue value={row.amount} format={leaderAmountText} />. </span>)}{l.note}</>
            : l.kind === "single" ? <>Only one company works this stage here: <CompanyName id={l.companyId} /></>
                : l.tracked ? `No source splits this stage by company; ${l.tracked} companies work it here.` : "No company works this stage here.";
        region = <figure className="mt-gap"><figcaption><span aria-hidden="true">{r.emoji}</span> {r.name}, by company</figcaption><p>{text}</p></figure>;
    }
    return <div className="mt-rg-focus">
        <div>
            <p className="mt-top mt-rg-top">
                <span><span aria-hidden="true">{r.emoji}</span> {r.name}{share.kind === "named" ? "" : ":"}</span>
                <b className={share.kind === "named" ? undefined : "is-none"}>
                    {share.kind === "named" ? `${shareText(share)} of world` : share.kind === "unnamed" ? "not split out" : share.kind === "gap" ? "no country split" : shareText(share)}
                </b>
                {share.kind !== "gap" ? <FootnoteRef sources={share.sources} asOf={share.asOf} confidence="estimated" /> : null}
            </p>
            {drawn
                ? <WaffleGrid rows={[{ id: `world-${stage}`, label: "🌐 World, by country", shares: drawn.value, source: drawn }]} />
                : <figure className="mt-gap"><figcaption><span aria-hidden="true">🌐</span> World, by country</figcaption><p>{world.kind === "gap" ? <>{world.text}<FootnoteRef sources={world.sources} asOf="2026" confidence="reported" /></> : null}</p></figure>}
            {share.kind === "unnamed" ? <p className="mt-note mt-rg-basis">{r.name} is inside the {percent(share.other)} the source does not split by country.</p> : null}
        </div>
        <div>{region}</div>
    </div>;
}

export function StageOverview({ r, metal, stage, sites, onStage }: { r: MetalRegion; metal: RegionMetalId; stage: MetalStage | "all"; sites: readonly Site[]; onStage: (s: MetalStage) => void }) {
    return stage === "all" ? <StageCards r={r} metal={metal} sites={sites} onStage={onStage} /> : <StageFocus r={r} metal={metal} stage={stage} />;
}

// --- Companies --------------------------------------------------------------

// Every company at the picked stages, one row each, a mark per stage it
// works here and its count of matching sites; most sites first.
export function CompanyGrid({ r, stages, sites }: { r: MetalRegion; stages: readonly MetalStage[]; sites: readonly Site[] }) {
    const byId = new Map<string, Company>();
    for (const s of stages) for (const c of stageCompanies(r, s)) byId.set(c.id, c);
    const count = (id: string) => sites.filter((s) => s.companyId === id).length;
    const rows = [...byId.values()].sort((a, b) => count(b.id) - count(a.id) || a.name.localeCompare(b.name));
    const tagged = new Map(METAL_STAGES.map((s) => [s, new Set(stageCompanies(r, s).map((c) => c.id))]));
    const { visible, toggle } = useFold(rows, 10, "companies");
    if (rows.length === 0) return <p className="mt-note">No company tracked at this stage here.</p>;
    return <div className="mt-rg-scroll"><table className="mt-rg-grid">
        <thead><tr>
            <th>Company</th>
            {METAL_STAGES.map((s) => <th key={s} title={STAGE_LABEL[s]}>{SHORT_STAGE[s]}</th>)}
            <th>Sites</th>
        </tr></thead>
        <tbody>
            {visible.map((c) => <tr key={c.id}>
                <td><CompanyName id={c.id} /></td>
                {METAL_STAGES.map((s) => <td key={s} className="mt-rg-dot">
                    {tagged.get(s)?.has(c.id) ? <i aria-label={STAGE_LABEL[s]} /> : null}
                </td>)}
                <td className="mt-rg-num">{count(c.id) || ""}</td>
            </tr>)}
        </tbody>
    </table>{toggle}</div>;
}

// --- Sites ------------------------------------------------------------------

const STATUS_TEXT: Record<string, string> = { operating: "Running", construction: "Building", announced: "Planned", closed: "Closed" };

export function SiteList({ sites, selected, onSelect }: { sites: readonly Site[]; selected: string | null; onSelect: (id: string | null) => void }) {
    // The picked site always shows, even when it sits in the folded tail.
    const ordered = selected ? [...sites.filter((s) => s.id === selected), ...sites.filter((s) => s.id !== selected)] : sites;
    const { visible, toggle } = useFold(ordered, 8, "sites");
    if (sites.length === 0) return <p className="mt-note">No site matches these filters.</p>;
    return <><ul className="mt-rg-sitelist">
        {visible.map((s) => <li key={s.id} id={`site-${s.id}`} className={s.id === selected ? "is-selected" : undefined}>
            <button type="button" className="mt-rg-site" aria-pressed={s.id === selected} onClick={() => onSelect(s.id === selected ? null : s.id)}>
                <span className="mt-rg-site-name">{s.name}</span>
                <span className="mt-rg-site-meta">
                    {getCompany(s.companyId)?.name ?? s.companyId} · <Flag code={s.country} decorative /> {s.admin1 ?? countryName(s.country)}
                </span>
            </button>
            <span className="mt-rg-chips">
                {s.stages.filter(isMetalStage).map((st) => <span key={st}>{SHORT_STAGE[st]}</span>)}
                <span className={`is-${s.status ?? "operating"}`}>{STATUS_TEXT[s.status ?? "operating"]}</span>
            </span>
            <FootnoteRef sources={s.sources} asOf="2026" confidence="reported" />
        </li>)}
    </ul>{toggle}</>;
}

// --- Policy -----------------------------------------------------------------

export function PolicyList({ measures }: { measures: readonly PolicyMeasure[] }) {
    const { visible, toggle } = useFold(measures, 6, "measures");
    if (measures.length === 0) return <p className="mt-note">No measure tracked for this stage here.</p>;
    return <><ul className="mt-rg-policy">
        {visible.map((m) => <li key={m.id}>
            <a href={`/policy#measure=${m.id}`}>{m.title}</a>
            <span>{MEASURE_TYPE_LABEL[m.type]} · {MEASURE_STATUS_LABEL[m.status]}</span>
        </li>)}
    </ul>{toggle}</>;
}
