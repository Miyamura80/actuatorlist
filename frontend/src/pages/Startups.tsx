import { STARTUPS_PATH } from "../../../src/paths";
import { useEffect, useState } from "react";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { CompanyLogo } from "../components/CompanyLogo";
import {
    FundingTreemap,
    GroupControls,
    type GroupPill,
    groupItems,
    PILL_ICONS,
    paletteAt,
    type TreemapItem,
} from "../components/treemap/FundingTreemap";
import { XProfileLink } from "../components/treemap/XProfileLink";
import { syncRowLink, useRowLinks } from "../lib/row-links";
import { resolveBrand } from "../../../src/brands";
import { countryFlag } from "../../../src/country-flag";
import { countryLabel, formatMetric, STARTUP_DRIVES, STARTUP_METRICS, STARTUP_SEGMENTS, STARTUPS, type Startup, type StartupMetric, type StartupSegment } from "../../../src/startups";
import "./tools.css";
import "./startups.css";

const TITLE = "Actuator startups";
// Tiles show a mark only when a real logo can load: self-hosted, or a known
// domain with the logo provider's key set. Initials would just repeat the name.
const HAS_LOGO_KEY = Boolean(import.meta.env.VITE_LOGO_DEV_TOKEN);
const hasLogo = (id: string): boolean => {
    const b = resolveBrand(id);
    return Boolean(b?.logo || (b?.domain && HAS_LOGO_KEY));
};
// Canvas per view: one wide map, or two squarer ones side by side.
const SIZE = { single: { W: 1000, H: 440 }, both: { W: 640, H: 440 } };
const COMPANY_COLORS: Record<string, string> = Object.fromEntries(
    STARTUPS.map((s, i) => [s.id, s.id === "atlas-motion" ? "var(--cyan)" : paletteAt(i)]),
);
const SEGMENT_COLORS: Record<StartupSegment, string> = {
    joint: "#8fb4ff",
    linear: "#b9f2a1",
    reducer: "#ffe08a",
    motor: "var(--cyan)",
    soft: "#f5a8e0",
    production: "#ffb38a",
};
const COUNTRY_COLORS: Record<string, string> = Object.fromEntries(
    [...new Set(STARTUPS.map((s) => s.country))].map((c, i) => [c, paletteAt(i)]),
);

// How tiles are coloured and clustered: one colour per company, or nested
// treemaps per segment or per country.
type Group = "company" | "segment" | "country";
// "company" is what is left with both pills off, so only the groupings get one.
const PILLS: GroupPill<Group>[] = [
    // What part of the drive train the company sells.
    { id: "segment", label: "Segment", icon: PILL_ICONS.layers },
    // Where the company is from.
    { id: "country", label: "Country", icon: PILL_ICONS.globe },
];

function groupKey(s: Startup, group: Group): string {
    if (group === "segment") return s.segment;
    if (group === "country") return s.country;
    return s.id;
}

function groupColor(key: string, group: Group): string {
    if (group === "segment") return SEGMENT_COLORS[key as StartupSegment];
    if (group === "country") return COUNTRY_COLORS[key] ?? paletteAt(0);
    return COMPANY_COLORS[key] ?? paletteAt(0);
}

function groupLabel(key: string, group: Group): string {
    if (group === "segment") return STARTUP_SEGMENTS[key as StartupSegment].label;
    if (group === "country") return countryLabel(key);
    return key;
}

// Groups ordered by money raised, members keeping their list order.
function summarise(group: Group) {
    return groupItems(STARTUPS, (s) => groupKey(s, group), (s) => s.raisedUsd).map((g) => ({
        ...g,
        floor: g.members.some((s) => s.raisedIsFloor || s.raisedUsd === null),
    }));
}

function treemapItems(metric: StartupMetric, group: Group): TreemapItem[] {
    return STARTUPS.map((s) => {
        const valueText = formatMetric(metric, s[metric], metric === "raisedUsd" && s.raisedIsFloor);
        return {
            id: s.id,
            name: s.name,
            value: s[metric],
            valueText,
            color: groupColor(groupKey(s, group), group),
            group: groupKey(s, group),
            title: `${s.name}: ${valueText} · ${STARTUP_SEGMENTS[s.segment].label}${s.drives ? ` · ${s.drives.types.map((d) => STARTUP_DRIVES[d]).join(", ")}` : ""}`,
            logo: hasLogo(s.id),
        };
    });
}

export function Startups({ menuOpen = false }: { menuOpen?: boolean }) {
    const [group, setGroup] = useState<Group>("segment");
    const [focus, setFocus] = useState<string | null>(null);
    useRowLinks(".su-row");
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => {
            document.title = prev;
        };
    }, []);
    // A map that is mostly hatched says nothing, so output gets its own map only
    // once at least half the startups report it; until then it is a row badge.
    const outputMap = STARTUPS.filter((s) => s.unitsPerMonth !== null).length * 2 >= STARTUPS.length;
    const metrics: StartupMetric[] = outputMap ? ["raisedUsd", "unitsPerMonth"] : ["raisedUsd"];
    const both = metrics.length > 1;
    const summary = group === "company" ? [] : summarise(group);
    const rows = group === "company" ? STARTUPS : summary.flatMap((g) => g.members);

    return (
        <div className="tool-page">
            <PublicHeader path={STARTUPS_PATH} initialOpen={menuOpen} />
            <main className="tool-main">
                <header className="tool-head">
                    <p className="tool-kicker">Startups</p>
                    <h1>Actuator startups</h1>
                    <p className="tool-lede">New makers of actuators and their production lines, sized by money raised (+ means some rounds undisclosed).</p>
                </header>

                {/* Opens grouped by segment. Turning the lit pill off colours per company,
                    which needs no legend. */}
                <GroupControls
                    pills={PILLS}
                    group={group}
                    rest="company"
                    setGroup={setGroup}
                    legendLabel={`${group === "segment" ? "Segments" : "Countries"}, by money raised`}
                    legend={summary.map((g) => ({
                        key: g.key,
                        label: groupLabel(g.key, group),
                        color: groupColor(g.key, group),
                        figure: formatMetric("raisedUsd", g.total || null, g.floor),
                        title: group === "segment" ? STARTUP_SEGMENTS[g.key as StartupSegment].blurb : undefined,
                    }))}
                />

                <div className={`su-maps${both ? " both" : ""}`}>
                    {metrics.map((m) => (
                        <FundingTreemap
                            key={m}
                            id={m}
                            caption={STARTUP_METRICS[m].label}
                            items={treemapItems(m, group)}
                            {...SIZE[both ? "both" : "single"]}
                            grouped={group !== "company"}
                            focus={focus}
                            setFocus={setFocus}
                        />
                    ))}
                </div>

                <div className="su-list">
                    <div className="su-head" aria-hidden="true">
                        <span>Company</span>
                        <span />
                        <span>Raised</span>
                        <span />
                    </div>
                    {rows.map((s) => (
                        <details
                            key={s.id}
                            id={s.id}
                            onToggle={syncRowLink}
                            className={`su-row${focus === s.id ? " on" : ""}`}
                            onMouseEnter={() => setFocus(s.id)}
                            onMouseLeave={() => setFocus(null)}
                        >
                            <summary>
                                <span className="su-co">
                                    <i className="su-swatch" style={{ background: groupColor(groupKey(s, group), group) }} />
                                    <CompanyLogo name={s.id} size={22} className="su-logo" />
                                    {s.name}
                                    <span className="su-flag" role="img" aria-label={countryLabel(s.country)} title={countryLabel(s.country)}>
                                        {countryFlag(s.country)}
                                    </span>
                                    {s.unitsPerMonth !== null && (
                                        <span className="su-badge" title={STARTUP_METRICS.unitsPerMonth.label}>
                                            {formatMetric("unitsPerMonth", s.unitsPerMonth)}
                                        </span>
                                    )}
                                </span>
                                <XProfileLink name={s.name} handle={s.x} />
                                <span className="su-fig">{formatMetric("raisedUsd", s.raisedUsd, s.raisedIsFloor)}</span>
                                <svg className="su-chev" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
                                </svg>
                            </summary>
                            <dl className="su-detail">
                                <dt>HQ</dt>
                                <dd>{s.hq}</dd>
                                <dt>Segment</dt>
                                <dd>{STARTUP_SEGMENTS[s.segment].label}</dd>
                                {s.drives && (
                                    <>
                                        <dt>Drive</dt>
                                        <dd>
                                            {s.drives.types.map((d) => (
                                                <span key={d} className="su-drive">
                                                    {STARTUP_DRIVES[d]}
                                                </span>
                                            ))}
                                            <a className="su-drive-src" href={s.drives.source.url} rel="noopener" target="_blank">
                                                {s.drives.source.label}
                                            </a>
                                        </dd>
                                    </>
                                )}
                                <dt>Country</dt>
                                <dd>{countryLabel(s.country)}</dd>
                                <dt>Round</dt>
                                <dd>{s.round ?? "Undisclosed"}</dd>
                                <dt>Lead</dt>
                                <dd>
                                    {s.leadInvestor ? (
                                        <span className="with-logo">
                                            <CompanyLogo name={s.leadInvestor} size={16} />
                                            {s.leadInvestor}
                                        </span>
                                    ) : (
                                        "Undisclosed"
                                    )}
                                </dd>
                                <dt>Output</dt>
                                <dd>{s.volumeNote}</dd>
                                <dt>Links</dt>
                                <dd>
                                    {s.url && (
                                        <>
                                            <a href={s.url} rel="noopener" target="_blank">
                                                Website
                                            </a>
                                            {" · "}
                                        </>
                                    )}
                                    {[s.source, ...(s.moreSources ?? [])].map((src, i) => (
                                        <span key={src.url}>
                                            {i > 0 && " · "}
                                            <a href={src.url} rel="noopener" target="_blank">
                                                {src.label}
                                            </a>
                                        </span>
                                    ))}
                                </dd>
                            </dl>
                        </details>
                    ))}
                </div>
                <p className="su-note">
                    Figures are company-reported or from press coverage and are not independently verified.
                </p>
            </main>
            <PublicFooter />
        </div>
    );
}
