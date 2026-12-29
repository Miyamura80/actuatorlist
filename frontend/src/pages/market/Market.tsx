import { useEffect, useState } from "react";
import { ProjectionChart } from "../../components/market/ProjectionChart";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { InfoTip } from "../../components/ui/InfoTip";
import { DRIVER_CHARTS, HUMANOID_ACTUATOR_CHART, MARKET_AS_OF, MARKET_PATH, MARKET_SCOPES, type MarketChart, exactCount, exactUsd, formatCount, formatUsd } from "../../../../src/market";
import { JointFlows } from "./JointFlows";
import { Splits } from "./Splits";
import { Refs, SourceList } from "./sources";
import { Switch } from "./Switch";
import "../tools.css";
import "./market.css";

const TITLE = "Robot actuator market";

const RELATED = [
    ["/metals/market", "The market for magnet metals"],
    ["/bom", "What one actuator costs to build"],
    ["/humanoids", "Humanoids, joint by joint"],
    ["/prices", "Actuator price history"],
    ["/trends", "Market shares over time"],
] as const;

export function Market({ menuOpen = false }: { menuOpen?: boolean }) {
    const [driver, setDriver] = useState(DRIVER_CHARTS[0]?.id ?? "");
    const chart = DRIVER_CHARTS.find((c) => c.id === driver) ?? DRIVER_CHARTS[0];
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => {
            document.title = prev;
        };
    }, []);
    return (
        <div className="tool-page">
            <PublicHeader path={MARKET_PATH} initialOpen={menuOpen} />
            <main className="tool-main">
                <header className="tool-head">
                    <h1>The market for robot actuators</h1>
                    <p className="tool-lede">Small today. Most of the growth forecasters expect comes from humanoids.</p>
                </header>

                <section className="ma-section" aria-labelledby="ma-size">
                    <div className="ma-head">
                        <h2 id="ma-size">How big it is</h2>
                        <InfoTip label="About these sizes">
                            <span>Different publishers, years and definitions. The bars do not add up or nest exactly.</span>
                            {MARKET_SCOPES.map((s) => (
                                <span key={s.id}>
                                    <b>{s.label}</b> {s.counts}.
                                </span>
                            ))}
                        </InfoTip>
                    </div>
                    <Scopes />
                </section>

                <section className="ma-section" aria-labelledby="ma-forecast">
                    <h2 id="ma-forecast">Where it is heading</h2>
                    <Projection chart={HUMANOID_ACTUATOR_CHART} />
                </section>

                <section className="ma-section" aria-labelledby="ma-drivers">
                    <h2 id="ma-drivers">What drives it</h2>
                    <Switch label="Chart" options={DRIVER_CHARTS.map((c) => ({ id: c.id, label: c.tab }))} value={driver} onChange={setDriver} />
                    {chart && <Projection key={chart.id} chart={chart} />}
                </section>

                <JointFlows />
                <Splits />

                <nav className="ma-related" aria-label="Related pages">
                    {RELATED.map(([href, label]) => (
                        <a key={href} href={href}>
                            {label}
                        </a>
                    ))}
                </nav>
                <SourceList />
                <p className="ma-asof">As of {MARKET_AS_OF}.</p>
            </main>
            <PublicFooter />
        </div>
    );
}

function Projection({ chart }: { chart: MarketChart }) {
    const usd = chart.unit === "USD";
    return (
        <ProjectionChart
            title={chart.title}
            note={chart.note}
            series={chart.series}
            log={chart.log}
            format={usd ? formatUsd : formatCount}
            formatExact={usd ? exactUsd : exactCount}
            renderSources={(s) => <Refs ids={s.sources} />}
        />
    );
}

// Published market sizes on one linear scale, so the gap between robot
// actuators and the wider markets shows at its true size.
function Scopes() {
    const max = Math.max(...MARKET_SCOPES.map((s) => s.value));
    return (
            <ul className="ma-scopes">
                {MARKET_SCOPES.map((s) => (
                    <li key={s.id} className={s.robots ? "is-robots" : undefined}>
                        <span className="ma-scope-name">
                            {s.label}
                        </span>
                        <span className="ma-scope-bar">
                            <i style={{ width: `${(s.value / max) * 100}%` }} />
                        </span>
                        <span className="ma-scope-value">
                            <b>{formatUsd(s.value)}</b> {s.year}
                            <Refs ids={s.sources} />
                        </span>
                    </li>
                ))}
            </ul>
    );
}
