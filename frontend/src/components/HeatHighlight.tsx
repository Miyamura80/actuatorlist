import { HEAT_PATH, HEAT_TITLE, heatHighlight } from "../../../src/benchmarks/heat";
import { colorForBrand } from "../lib/brands";
import { Link } from "../lib/router";
import type { Actuator } from "../types";
import { BrandGlyph } from "./BrandGlyph";
import { Curve, thermalLayout } from "./benchmarks/thermal-plot";

const FRAME = { w: 420, h: 84, pad: { l: 8, r: 0, t: 12, b: 12 } };

// The one heat curve among the home page highlights: what a single actuator
// held in its maker's test, drawn small, and the way to every curve.
export function HeatHighlight({ actuators }: { actuators: Actuator[] }) {
    const best = heatHighlight();
    const actuator = actuators.find((a) => a.id === best?.run.actuatorId);
    if (!best || !actuator) return null;
    const curve = thermalLayout([{ label: actuator.name, run: best.run, stroke: colorForBrand(actuator.brand), dash: "", heldDash: "2 4" }], { ...FRAME, unit: "nm" }).series[0];
    return (
        <Link to={HEAT_PATH} className="hi-card hi-heat">
            <div className="hi-head">
                <BrandGlyph className="hi-tag" />
                <div>
                    <h3>{HEAT_TITLE}</h3>
                    <p>{best.run.independence === "vendor" ? "Maker's own test" : "Published test"}</p>
                </div>
            </div>
            <p className="hi-heat-claim">
                {actuator.name} holds <b>{best.top}</b>, <b>{best.held}</b>
            </p>
            <svg viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} aria-hidden="true">
                {curve ? <Curve s={curve} i={0} /> : null}
            </svg>
            <span className="hi-heat-go" aria-hidden="true">→</span>
        </Link>
    );
}
