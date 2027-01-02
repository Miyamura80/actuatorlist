import { METALS_PATH } from "../../../../../src/paths";
import { useEffect, useState } from "react";
import { resolveBrand } from "../../../../../src/brands";
import { countryFlag } from "../../../../../src/country-flag";
import { formatValue } from "../../../../../src/supply-chain/format";
import { METALS_AS_OF, companyPageHref } from "../../../../../src/supply-chain/metals";
import {
    METAL_STARTUP_SEGMENTS,
    METAL_STARTUPS,
    METAL_STARTUPS_PATH,
    type MetalStartup,
    type MetalStartupSegment,
    raisedText,
    startupRaised,
} from "../../../../../src/supply-chain/metals/startups";
import { getCompany } from "../../../../../src/supply-chain/registry";
import { getSource } from "../../../../../src/supply-chain/sources";
import { countryLabel } from "../../../../../src/startups";
import { CompanyLogo } from "../../../components/CompanyLogo";
import { SEGMENT_COLOR } from "./InvestorLedger";
import {
    FundingTreemap,
    GroupControls,
    type GroupPill,
    groupItems,
    PILL_ICONS,
    paletteAt,
    type TreemapItem,
} from "../../../components/treemap/FundingTreemap";
import { StartupPanel } from "../../../components/treemap/StartupPanel";
import { XProfileLink } from "../../../components/treemap/XProfileLink";
import { syncRowLink, useRowLinks } from "../../../lib/row-links";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import "../../tools.css";
import "../../startups.css";
import "./metals.css";

// /metals/startups: the /startups treemap for the magnet metal chain. Tiles
// are sized by disclosed money raised; the pills regroup them by stage or
// country, and each row folds out to its rounds and their sources.

const TITLE = "Magnet metal startups";
const HAS_LOGO_KEY = Boolean(import.meta.env.VITE_LOGO_DEV_TOKEN);
const hasLogo = (id: string): boolean => {
    const b = resolveBrand(id);
    return Boolean(b?.logo || (b?.domain && HAS_LOGO_KEY));
};

// Largest first, so the list reads like the map.
const STARTUPS = [...METAL_STARTUPS].sort((a, b) => startupRaised(b) - startupRaised(a));

const COMPANY_COLORS: Record<string, string> = Object.fromEntries(STARTUPS.map((s, i) => [s.id, paletteAt(i)]));
// Ore to magnet, then the two side routes.
const SEGMENT_COLORS = SEGMENT_COLOR;
const COUNTRY_COLORS: Record<string, string> = Object.fromEntries(
    [...new Set(STARTUPS.map((s) => s.country))].map((c, i) => [c, paletteAt(i + 1)]),
);

type Group = "company" | "segment" | "country";
const PILLS: GroupPill<Group>[] = [
    { id: "segment", label: "Stage", icon: PILL_ICONS.layers },
    { id: "country", label: "Country", icon: PILL_ICONS.globe },
];

const keyOf = (s: MetalStartup, g: Group): string => (g === "segment" ? s.segment : g === "country" ? s.country : s.id);

function colorOf(key: string, g: Group): string {
    if (g === "segment") return SEGMENT_COLORS[key as MetalStartupSegment];
    if (g === "country") return COUNTRY_COLORS[key] ?? paletteAt(0);
    return COMPANY_COLORS[key] ?? paletteAt(0);
}

const labelOf = (key: string, g: Group): string =>
    g === "segment" ? METAL_STARTUP_SEGMENTS[key as MetalStartupSegment].label : countryLabel(key);

const money = (n: number) => formatValue(n, "USD");

function items(g: Group): TreemapItem[] {
    return STARTUPS.map((s) => ({
        id: s.id,
        name: s.name,
        value: startupRaised(s),
        valueText: raisedText(s),
        color: colorOf(keyOf(s, g), g),
        group: keyOf(s, g),
        title: `${s.name}: ${raisedText(s)} · ${METAL_STARTUP_SEGMENTS[s.segment].label} · ${countryLabel(s.country)}`,
        logo: hasLogo(s.id),
    }));
}

function SourceLinks({ ids }: { ids: readonly string[] }) {
    return (
        <>
            {ids.map((id) => {
                const src = getSource(id);
                return src ? (
                    <a key={id} className="su-drive-src" href={src.url} rel="noopener" target="_blank">
                        {src.publisher}
                    </a>
                ) : null;
            })}
        </>
    );
}

// What a row folds out to, and what the side panel shows.
function Detail({ s }: { s: MetalStartup }) {
    const company = s.companyId ? getCompany(s.companyId) : undefined;
    const page = company ? companyPageHref(company) : undefined;
    return (
        <dl className="su-detail">
            <dt>Makes</dt>
            <dd>{s.note}</dd>
            <dt>Stage</dt>
            <dd>{METAL_STARTUP_SEGMENTS[s.segment].label}</dd>
            <dt>HQ</dt>
            <dd>
                {s.hq}, {countryLabel(s.country)}
            </dd>
            <dt>Rounds</dt>
            <dd>
                <ul className="mt-su-rounds">
                    {s.rounds.map((r) => (
                        <li key={r.label}>
                            <span className="su-fig">
                                {r.amount.confidence === "estimated" ? "~" : ""}
                                {money(r.amount.value)}
                            </span>{" "}
                            {r.label}, {r.amount.asOf}
                            {r.lead ? <>, led by {r.lead}</> : null}
                            {r.amount.note ? <span className="mt-su-note"> {r.amount.note}</span> : null}{" "}
                            <SourceLinks ids={r.amount.sources} />
                        </li>
                    ))}
                </ul>
                {s.floor ? <span className="mt-su-note">Other rounds are undisclosed, so the total is a floor.</span> : null}
            </dd>
            {s.status ? (
                <>
                    <dt>Status</dt>
                    <dd>
                        {s.status.value} <SourceLinks ids={s.status.sources} />
                    </dd>
                </>
            ) : null}
            {s.url || page ? (
                <>
                    <dt>Links</dt>
                    <dd>
                        {s.url ? (
                            <a href={s.url} rel="noopener" target="_blank">
                                Website
                            </a>
                        ) : null}
                        {s.url && page ? " · " : null}
                        {page ? <a href={page}>Supply chain profile</a> : null}
                    </dd>
                </>
            ) : null}
        </dl>
    );
}

function Row({ s, group, focus, setFocus }: { s: MetalStartup; group: Group; focus: string | null; setFocus: (id: string | null) => void }) {
    return (
        <details id={s.id} onToggle={syncRowLink} className={`su-row${focus === s.id ? " on" : ""}`} onMouseEnter={() => setFocus(s.id)} onMouseLeave={() => setFocus(null)}>
            <summary>
                <span className="su-co">
                    <i className="su-swatch" style={{ background: colorOf(keyOf(s, group), group) }} />
                    <CompanyLogo name={s.id} size={22} className="su-logo" />
                    {s.name}
                    <span className="su-flag" role="img" aria-label={countryLabel(s.country)} title={countryLabel(s.country)}>
                        {countryFlag(s.country)}
                    </span>
                    {s.status ? <span className="su-badge" title={s.status.value}>Listed</span> : null}
                </span>
                <XProfileLink name={s.name} handle={s.x} />
                <span className="su-fig">{raisedText(s)}</span>
                <svg className="su-chev" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
            </summary>
            <Detail s={s} />
        </details>
    );
}

export function MetalStartups({ menuOpen = false }: { menuOpen?: boolean }) {
    const [group, setGroup] = useState<Group>("segment");
    const [focus, setFocus] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const open = STARTUPS.find((s) => s.id === openId);
    useRowLinks(".su-row");
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => {
            document.title = prev;
        };
    }, []);
    const summary =
        group === "company"
            ? []
            : groupItems(STARTUPS, (s) => keyOf(s, group), startupRaised).map((g) => ({
                  ...g,
                  floor: g.members.some((s) => s.floor),
              }));
    const rows = group === "company" ? STARTUPS : summary.flatMap((g) => g.members);
    const total = STARTUPS.reduce((t, s) => t + startupRaised(s), 0);

    return (
        <div className="tool-page mt-page">
            <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
            <main className="tool-main">
                <header className="tool-head mt-head">
                    <p className="tool-kicker">
                        <a href={METALS_PATH}>Magnet metals</a> · as of {METALS_AS_OF}
                    </p>
                    <h1>Magnet metal startups</h1>
                    <p className="tool-lede">
                        New companies refining, recycling and pressing magnet metals, sized by money raised: {money(total)}+ across{" "}
                        {STARTUPS.length}. + means some rounds undisclosed, ~ a currency conversion.
                    </p>
                </header>

                <GroupControls
                    pills={PILLS}
                    group={group}
                    rest="company"
                    setGroup={setGroup}
                    legendLabel={`${group === "segment" ? "Stages" : "Countries"}, by money raised`}
                    legend={summary.map((g) => ({
                        key: g.key,
                        label: labelOf(g.key, group),
                        color: colorOf(g.key, group),
                        figure: `${money(g.total)}${g.floor ? "+" : ""}`,
                        title: group === "segment" ? METAL_STARTUP_SEGMENTS[g.key as MetalStartupSegment].blurb : undefined,
                    }))}
                />

                <div className="su-maps">
                    <FundingTreemap
                        id="metal-raised"
                        caption="Money raised"
                        items={items(group)}
                        W={1000}
                        H={440}
                        grouped={group !== "company"}
                        focus={focus}
                        setFocus={setFocus}
                        onSelect={setOpenId}
                    />
                </div>

                <div className="su-list">
                    <div className="su-head" aria-hidden="true">
                        <span>Company</span>
                        <span />
                        <span>Raised</span>
                        <span />
                    </div>
                    {rows.map((s) => (
                        <Row key={s.id} s={s} group={group} focus={focus} setFocus={setFocus} />
                    ))}
                </div>
                <p className="su-note">
                    Equity and grants count; loans and offtake deals do not. Figures are company-reported or from press coverage. Who backs them:{" "}
                    <a href="/metals/investors">Magnet metal investors</a>. Actuator makers are on <a href="/startups">Actuator startups</a>.
                </p>
            </main>
            <PublicFooter />
            {open && (
                <StartupPanel
                    startup={open}
                    chip={{ label: METAL_STARTUP_SEGMENTS[open.segment].label, color: SEGMENT_COLORS[open.segment] }}
                    raised={raisedText(open)}
                    page={METAL_STARTUPS_PATH}
                    onClose={() => setOpenId(null)}
                >
                    <Detail s={open} />
                </StartupPanel>
            )}
        </div>
    );
}

