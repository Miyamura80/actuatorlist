import { HEAT_PATH } from "../../../../src/paths";
import { HEAT_TITLE, allMakerTests } from "../../../../src/benchmarks/heat";
import { HeatChart } from "../../pages/heat/HeatChart";
import { LinkedHighlight } from "./LinkedHighlight";

// Every heat curve among the home page highlights: the /heat chart, shorter,
// under a heading that leads to the page with its conditions and sources.
export function HeatHighlight() {
    const sub = <>{allMakerTests() ? "Makers' own tests" : "Published tests"} · setups differ, not a ranking</>;
    return (
        <LinkedHighlight to={HEAT_PATH} title={HEAT_TITLE} sub={sub} className="hi-heat">
            <HeatChart unit="nm" height={320} />
        </LinkedHighlight>
    );
}
