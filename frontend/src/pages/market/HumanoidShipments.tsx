import { InfoTip } from "../../components/ui/InfoTip";
import { COUNTS_2025, FACTS, GROWTH_NOTE, HUMANOID_GROWTH, HUMANOID_SHIPMENT_CHART, HUMANOID_YEAR_ON_YEAR, QUADRUPED_YEAR_ON_YEAR, formatCount, formatTimes } from "../../../../src/market";
import { Projection } from "./Projection";
import { Refs } from "./sources";

const NOW = HUMANOID_YEAR_ON_YEAR;
const DOGS = QUADRUPED_YEAR_ON_YEAR;
const COUNT_SOURCES = [...FACTS.humanoidsInstalled2025.sources, ...FACTS.humanoidsFullSize2025.sources];
const FASTEST = Math.max(...HUMANOID_GROWTH.map((g) => g.timesPerYear));

// Robots, not dollars: shipments per year, and how fast they grow.
export function HumanoidShipments() {
    return (
        <section className="ma-section" aria-labelledby="ma-shipments">
            <div className="ma-head">
                <h2 id="ma-shipments">Humanoid shipments, year on year</h2>
                <InfoTip label="About these counts">
                    <span>{GROWTH_NOTE}</span>
                    <span>{COUNTS_2025}</span>
                    <span>H1 is January to June. We never set half a year against a full one.</span>
                </InfoTip>
            </div>
            <p className="ma-lead">
                <b>{formatTimes(NOW.times)}x</b> in a year: {formatCount(NOW.before)} shipped in the first half of 2025, {formatCount(NOW.after)} in the first half of 2026.
                <Refs ids={NOW.sources} /> Quadrupeds grew {formatTimes(DOGS.times)}x, from {formatCount(DOGS.before)} to {formatCount(DOGS.after)}.
                <Refs ids={DOGS.sources} />
            </p>
            <div className="ma-ship">
                <Projection chart={HUMANOID_SHIPMENT_CHART} />
                <div>
                    <h3 id="ma-growth">Growth per year</h3>
                    <ul className="ma-growth" aria-labelledby="ma-growth">
                        {HUMANOID_GROWTH.map((g) => (
                            <li key={g.id}>
                                <span className="ma-growth-when">
                                    {g.from} to {g.to}
                                    {g.projected && ", projected"}
                                </span>
                                <span className="ma-growth-bar">
                                    <i className={`pj-fill${g.projected ? " is-projected" : ""}`} style={{ width: `${(g.timesPerYear / FASTEST) * 100}%` }} />
                                </span>
                                <b>{formatTimes(g.timesPerYear)}x</b>
                                <small>
                                    {formatCount(g.before)} to {formatCount(g.after)}, {g.publisher}
                                    <Refs ids={g.sources} />
                                </small>
                            </li>
                        ))}
                    </ul>
                    <p className="ma-note">
                        Other 2025 counts: {formatCount(FACTS.humanoidsInstalled2025.value)} installed (Counterpoint), {formatCount(FACTS.humanoidsFullSize2025.value)} over 140 cm (IFR).
                        <Refs ids={COUNT_SOURCES} />
                    </p>
                </div>
            </div>
        </section>
    );
}
