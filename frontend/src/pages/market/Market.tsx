import { useEffect, useState } from "react";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { InfoTip } from "../../components/ui/InfoTip";
import { AI_SIZE_NOTE, HUMANOID_ACTUATOR_CHART, HUMANOID_YEAR_ON_YEAR, MARKET_AS_OF, MARKET_PATH, MARKET_SCOPES, formatTimes, formatUsd } from "../../../../src/market";
import { AiRobots } from "./AiRobots";
import { Compare } from "./Compare";
import { Drivers } from "./Drivers";
import { HumanoidShipments } from "./HumanoidShipments";
import type { Metric } from "./metric";
import { Projection } from "./Projection";
import { Splits } from "./Splits";
import { Refs, SourceList } from "./sources";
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
    const [metric, setMetric] = useState<Metric>("usd");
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
                    <h1>The actuator market for AI robotics</h1>
                    <p className="tool-lede">Humanoids, quadrupeds and robot arms. Small today, but humanoid shipments grew {formatTimes(HUMANOID_YEAR_ON_YEAR.times)}x in a year.</p>
                    <ul className="pj-legend" aria-label="How to read the charts">
                        <li>
                            <i className="pj-fill" /> Already happened
                        </li>
                        <li>
                            <i className="pj-fill is-projected" /> Projected
                        </li>
                    </ul>
                </header>

                <section className="ma-section" aria-labelledby="ma-size">
                    <div className="ma-head">
                        <h2 id="ma-size">How big it is</h2>
                        <InfoTip label="About these sizes">
                            <span>Different publishers, years and definitions. The bars do not add up or nest exactly.</span>
                            <span>{AI_SIZE_NOTE}</span>
                            {MARKET_SCOPES.map((s) => (
                                <span key={s.id}>
                                    <b>{s.label}</b> {s.counts}.
                                </span>
                            ))}
                        </InfoTip>
                    </div>
                    <Scopes />
                </section>

                <AiRobots metric={metric} setMetric={setMetric} />
                <HumanoidShipments />
                <Compare metric={metric} setMetric={setMetric} />

                <section className="ma-section" aria-labelledby="ma-forecast">
                    <h2 id="ma-forecast">What forecasters publish</h2>
                    <Projection chart={HUMANOID_ACTUATOR_CHART} />
                </section>

                <Drivers metric={metric} />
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
