import { HEAT_PATH, HEAT_TITLE, allMakerTests } from "../../../src/benchmarks/heat";
import { Link } from "../lib/router";
import { HeatChart } from "../pages/heat/HeatChart";
import { BrandGlyph } from "./BrandGlyph";

// Every heat curve among the home page highlights: the /heat chart, shorter,
// under a heading that leads to the page with its conditions and sources.
export function HeatHighlight() {
    return (
        <section className="hi-card hi-heat">
            <Link to={HEAT_PATH} className="hi-head">
                <BrandGlyph className="hi-tag" />
                <div>
                    <h3>{HEAT_TITLE}</h3>
                    <p>{allMakerTests() ? "Makers' own tests" : "Published tests"} · setups differ, not a ranking</p>
                </div>
                <span className="hi-heat-go" aria-hidden="true">→</span>
            </Link>
            <HeatChart unit="nm" height={320} />
        </section>
    );
}
