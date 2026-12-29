import { type ReactNode, useEffect, useState } from "react";
import type { MarketSeries } from "../../../../../src/market/types";
import { formatValue, percent } from "../../../../../src/supply-chain/format";
import { METALS_PATH } from "../../../../../src/supply-chain/metals";
import {
    ADAMAS_MAGNET_CAGR,
    COBALT_VALUE_2024,
    DEMAND_VIEWS,
    type DemandView,
    MAGNET_APPLICATIONS,
    MARKET_DISAGREEMENTS,
    MARKET_GAPS,
    MARKET_SIZE,
    METAL_DEMAND_RECORDS,
    METAL_MARKET_AS_OF,
    METAL_MARKET_PATH,
    METAL_USES,
    UNSPLIT_METALS,
    USE_LABEL,
    VALUE_BASIS,
    chartSeries,
    magnetMetalValue2024,
} from "../../../../../src/supply-chain/metals/demand";
import { MAGNET_PRICE, MAGNET_USD_CUE, MAGNET_USD_NOTES, METAL_FLOWS, METAL_FLOW_NOTES, METAL_USD, type Metric, ROBOT_VALUES } from "../../../../../src/supply-chain/metals/demand-value";
import { getMetal } from "../../../../../src/supply-chain/metals/elements";
import { type Sourced, isSourced } from "../../../../../src/supply-chain/sourced";
import { ProjectedTag } from "../../../components/market/Projected";
import { ProjectionChart } from "../../../components/market/ProjectionChart";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { FootnotesProvider, useFootnotes } from "../../../components/supply-chain/footnotes";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { SourcesSection } from "../../../components/supply-chain/SourcesSection";
import { Fold } from "../../../components/ui/Fold";
import { InfoTip } from "../../../components/ui/InfoTip";
import { MagnetUseSankey } from "./MagnetUseSankey";
import { MagnetYears } from "./MagnetYears";
import { MarketTreemap, ROBOT_HEADLINE } from "./MarketTreemap";
import MetalUseSankey from "./MetalUseSankey";
import { METRICS, both } from "./metric";
import { Segments } from "./Segments";
import "../../tools.css";
import "../../startups.css";
import "../../../components/supply-chain/supply-chain.css";
import "./metals.css";
import "./metal-market.css";

const TITLE = "Magnet metal market";

function allSources(x: unknown): string[] {
    if (isSourced(x)) return x.sources;
    return x && typeof x === "object" ? Object.values(x).flatMap(allSources) : [];
}
const SOURCES_USED = [...new Set([...allSources(METAL_DEMAND_RECORDS), ...MAGNET_PRICE.sources, ...MARKET_DISAGREEMENTS.flatMap((d) => d.sources), ...UNSPLIT_METALS.flatMap((u) => u.sources)])];

// Numbers every source up front, so figures behind a tab are listed too.
function NumberSources() {
    const footnotes = useFootnotes();
    for (const id of SOURCES_USED) footnotes.number(id);
    return null;
}

function Section({ n, id, title, aside, children }: { n: string; id: string; title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <section className="mt-sec" id={id} aria-labelledby={`${id}-h`}>
            <h2 id={`${id}-h`}>
                <span>{n}</span>
                {title}
            </h2>
            {aside}
            {children}
        </section>
    );
}

// A part of a whole as one split bar.
function PartBar({ label, share }: { label: string; share: Sourced<number> }) {
    return (
        <div className="mm-part">
            <span>{label}</span>
            <b>{percent(share.value)}</b>
            <i aria-hidden="true">
                <em style={{ width: percent(share.value) }} />
            </i>
        </div>
    );
}

const cobaltBatteries = METAL_USES.find((m) => m.metal === "co")?.shares.filter((s) => s.use.endsWith("battery")).reduce((t, s) => t + s.share.value, 0) ?? 0;
const COBALT_BATTERIES: Sourced<number> = { ...MARKET_SIZE.cobaltVolume, value: cobaltBatteries, unit: "fraction", confidence: "modeled" };

function Sizes() {
    const s = MARKET_SIZE;
    return (
        <div className="mm-sizes">
            <section>
                <h3>Rare earths, all uses</h3>
                <p className="mm-big">
                    <SourcedValue value={s.reeValue} />
                </p>
                <p className="mm-sub">
                    <SourcedValue value={s.reeVolume} /> of element, 2024
                </p>
                <p className="mm-sub mm-basis">
                    The IEA's valuation
                    <InfoTip label="About the value of rare earths">
                        <span>Ours, for the magnet four at USGS prices: {formatValue(magnetMetalValue2024(), "USD")}.</span>
                        <span>{VALUE_BASIS}</span>
                    </InfoTip>
                </p>
                <PartBar label="Magnet metals, by value" share={s.magnetValueShare} />
                <PartBar label="Magnet metals, by weight" share={s.magnetVolumeShare} />
            </section>
            <section>
                <h3>Rare earth magnets</h3>
                <p className="mm-big">
                    <SourcedValue value={s.magnetValue} />
                </p>
                <p className="mm-sub">NdFeB and SmCo, 2025</p>
                <p className="mm-sub">
                    <SourcedValue value={s.magnetVolume} /> of NdFeB, 2020
                </p>
            </section>
            <section>
                <h3>Cobalt, all uses</h3>
                <p className="mm-big">
                    <SourcedValue value={COBALT_VALUE_2024} />
                </p>
                <p className="mm-sub mm-basis">
                    Our estimate, 2024
                    <InfoTip label="About the value of cobalt">{COBALT_VALUE_2024.note}</InfoTip>
                </p>
                <p className="mm-sub">
                    <SourcedValue value={s.cobaltVolume} /> used, 2025
                </p>
                <PartBar label="EV and device batteries, by weight, our estimate" share={COBALT_BATTERIES} />
            </section>
        </div>
    );
}

function ChartRef({ s }: { s: MarketSeries }) {
    return <FootnoteRef sources={s.sources} asOf={s.published ?? METAL_MARKET_AS_OF} confidence="estimated" />;
}

const FORMAT: Record<string, (v: number) => string> = {
    t: (v) => formatValue(v, "t"),
    USD: (v) => formatValue(v, "USD"),
};

// Every published digit, for the table under each chart.
const digits = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 3 });
const EXACT: Record<string, (v: number) => string> = {
    t: (v) => `${digits(v / 1e3)} kt`,
    USD: (v) => `$${digits(v / 1e9)}B`,
};

const unitOf = (v: DemandView): Metric => (v.series[0]?.unit === "USD" ? "usd" : "t");

function Outlook({ group, title, metric }: { group: DemandView["group"]; title: string; metric: Metric }) {
    const views = DEMAND_VIEWS.filter((v) => v.group === group && unitOf(v) === metric);
    const [label, setLabel] = useState(views[0]?.label ?? "");
    const view = views.find((v) => v.label === label);
    if (!view) return null;
    const unit = view.series[0]?.unit ?? "USD";
    return (
        <section className="mm-outlook">
            <div className="mm-outlook-head">
                <h3>{title}</h3>
                {views.length > 1 ? <Segments label={title} options={views.map((v) => ({ id: v.label, label: v.label }))} value={label} onChange={setLabel} /> : null}
            </div>
            <ProjectionChart key={view.id} title={view.title} note={view.note} series={view.series.map(chartSeries)} height={300} format={FORMAT[unit]} formatExact={EXACT[unit]} renderSources={(s) => <ChartRef s={s} />} />
        </section>
    );
}

function Robots({ metric }: { metric: Metric }) {
    // Some published tonnes are oxide and some element. The dollars put both on
    // one basis at one price, so they size the bars in either unit.
    const max = Math.max(...ROBOT_VALUES.map((r) => r.usd.value));
    return (
        <section className="mm-robots">
            <div className="mm-head">
                <h3>What robots add, NdPr per year</h3>
                <InfoTip label="About what robots add">
                    <span>Our estimate: published tonnes times the 2024 average price of $55/kg of oxide, held constant to 2050.</span>
                    {ROBOT_VALUES.map((r) => (
                        <span key={r.id}>
                            {r.label}: {r.basis}.
                        </span>
                    ))}
                </InfoTip>
                <span className="mk-own">our estimate{metric === "usd" ? ", 2024 prices" : null}</span>
            </div>
            <ul>
                {ROBOT_VALUES.map((r) => (
                    <li key={r.id} className={r.robots ? "is-robots" : undefined}>
                        <span className="mm-robot-name">
                            {r.label} {r.projected && <ProjectedTag />}
                        </span>
                        <i aria-hidden="true">
                            <em className={r.projected ? "pj-fill is-projected" : "pj-fill"} style={{ width: `${(r.usd.value / max) * 100}%` }} />
                        </i>
                        <span className="mm-robot-value">
                            <b>{both(metric, r.usd.value, r.value.value)[0]}</b>
                            {metric === "usd" ? <SourcedValue value={r.value} /> : <SourcedValue value={r.usd} />}
                        </span>
                    </li>
                ))}
            </ul>
            <p className="mt-note">
                Adamas: robotics is the largest NdFeB driver by 2040, total demand up{" "}
                <SourcedValue value={ADAMAS_MAGNET_CAGR} format={(v) => `${(v.value * 100).toFixed(1)}%`} /> a year.
            </p>
        </section>
    );
}

function UseFigures() {
    return (
        <Fold title="Every flow" count={METAL_FLOWS.length}>
            <ul className="mm-figures is-flows">
                {METAL_USES.flatMap((m) =>
                    m.shares.map((s) => {
                        const flow = METAL_FLOWS.find((f) => f.share === s.share);
                        return (
                            <li key={`${m.metal}-${s.use}`}>
                                <span>
                                    {m.metal === "nd" ? "Nd + Pr" : getMetal(m.metal)?.symbol} to {USE_LABEL[s.use]}
                                </span>
                                <b>{flow?.usd === undefined ? "not priced" : formatValue(flow.usd, "USD")}</b>
                                <SourcedValue value={s.share} />
                                <small>
                                    {m.basis}. {s.share.note}
                                </small>
                            </li>
                        );
                    }),
                )}
            </ul>
        </Fold>
    );
}

const USE_SOURCES = [...new Set([...Object.values(METAL_USD).flatMap((v) => v?.sources ?? []), ...METAL_USES.flatMap((m) => m.shares.flatMap((s) => s.share.sources)), ...UNSPLIT_METALS.flatMap((u) => u.sources)])];
const DOE_REF = MAGNET_APPLICATIONS[0]?.tonnes[2020];

function MagnetNotes() {
    return (
        <>
            <InfoTip label="About the uses of NdFeB magnets">
                {MAGNET_USD_NOTES.map((n) => (
                    <span key={n}>{n}</span>
                ))}
            </InfoTip>
            {DOE_REF ? <FootnoteRef sources={[...DOE_REF.sources, ...MAGNET_PRICE.sources]} asOf={MAGNET_PRICE.asOf} confidence="modeled" /> : null}
            <span className="mk-own">our estimate, August 2026 prices</span>
        </>
    );
}

export function MetalMarket({ menuOpen = false }: { menuOpen?: boolean }) {
    const [metric, setMetric] = useState<Metric>("usd");
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => {
            document.title = prev;
        };
    }, []);
    return (
        <div className="tool-page mt-page mm-page">
            <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
            <FootnotesProvider>
                <NumberSources />
                <main className="tool-main">
                    <header className="tool-head mt-head">
                        <p className="tool-kicker">
                            <a href={METALS_PATH}>Magnet metals</a> · as of {METAL_MARKET_AS_OF}
                        </p>
                        <h1>{TITLE}</h1>
                        <p className="tool-lede">What they are worth, where demand is heading and what they go into.</p>
                        <ul className="pj-legend" aria-label="How to read the charts">
                            <li>
                                <i className="pj-fill" /> Already happened
                            </li>
                            <li>
                                <i className="pj-fill is-projected" /> Projected
                            </li>
                        </ul>
                        <a className="mt-cta cta-primary" href={`${METAL_MARKET_PATH}.md`}>
                            Get the data
                        </a>
                    </header>

                    <Section n="01" id="size" title="How big it is">
                        <Sizes />
                    </Section>

                    <Section n="02" id="outlook" title="Where demand is heading" aside={<Segments label="Show the figures below in" options={METRICS} value={metric} onChange={setMetric} />}>
                        <div className="mm-outlooks">
                            <Outlook group="metals" title="The metals" metric={metric} />
                            <Outlook group="magnets" title="The magnets" metric={metric} />
                        </div>
                        <Robots metric={metric} />
                    </Section>

                    <Section n="03" id="share" title="Who takes the magnets">
                        <div className="mm-head">
                            <h3>NdFeB magnets by use</h3>
                            <MagnetNotes />
                        </div>
                        {metric === "usd" ? <p className="mm-cue">{MAGNET_USD_CUE}</p> : null}
                        <MagnetYears metric={metric} />
                    </Section>

                    <Section n="04" id="uses" title="What it goes into">
                        <div className="mm-head">
                            <h3>The metals</h3>
                            <InfoTip label="About the uses of each metal">
                                {METAL_FLOW_NOTES.map((n) => (
                                    <span key={n}>{n}</span>
                                ))}
                                {UNSPLIT_METALS.map((u) => (
                                    <span key={u.metal}>{u.text}</span>
                                ))}
                            </InfoTip>
                            <FootnoteRef sources={USE_SOURCES} asOf="2024 prices" confidence="modeled" />
                            <span className="mk-own">our estimate{metric === "usd" ? ", 2024 prices" : null}</span>
                        </div>
                        <div className="mt-flows">
                            <MetalUseSankey metric={metric} />
                        </div>
                        <UseFigures />
                        <div className="mm-head is-next">
                            <h3>The magnets</h3>
                            <MagnetNotes />
                        </div>
                        <MagnetUseSankey metric={metric} />
                    </Section>

                    <div className="mm-folds">
                        <Fold title="By metal, and neodymium by use" headline={ROBOT_HEADLINE}>
                            <MarketTreemap metric={metric} />
                        </Fold>
                        <Fold title="Where sources disagree" count={MARKET_DISAGREEMENTS.length}>
                            <dl className="mm-notes">
                                {MARKET_DISAGREEMENTS.map((d) => (
                                    <div key={d.title}>
                                        <dt>{d.title}</dt>
                                        <dd>
                                            {d.text}
                                            <FootnoteRef sources={d.sources} asOf={METAL_MARKET_AS_OF} confidence="estimated" />
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </Fold>
                        <Fold title="What is missing" count={MARKET_GAPS.length}>
                            <ul className="mm-gaps">
                                {MARKET_GAPS.map((g) => (
                                    <li key={g}>{g}</li>
                                ))}
                            </ul>
                        </Fold>
                    </div>
                    <SourcesSection />
                </main>
            </FootnotesProvider>
            <PublicFooter />
        </div>
    );
}
