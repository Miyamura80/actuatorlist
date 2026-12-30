import type { CSSProperties, ReactNode } from "react";
import { ProjectedTag } from "../../components/market/Projected";
import { InfoTip } from "../../components/ui/InfoTip";
import { AI_ARMS_NOTE, AI_ROBOTICS_DEFINITION, AI_ROBOTS, CONTEXT_NOTE, FLOW_VIEWS, type FlowView, type RobotType, dollarTotal, formatCount, jointTotal, scopedLabel } from "../../../../src/market";
import { FILL } from "./fills";
import { METRICS, type Metric, amount, both, jointsText } from "./metric";
import { Refs } from "./sources";
import { Switch } from "./Switch";

const TODAY = FLOW_VIEWS[0] as FlowView;
const LATER = FLOW_VIEWS.slice(1);
const CONTEXT = TODAY.inputs.map((i) => i.robot).filter((r) => !AI_ROBOTS.includes(r));
const span = (a: string, b: string) => (a === b ? a : `${a} to ${b}`);

interface Side {
    low: number;
    high: number;
    text: string;
    robots: string;
    sources: readonly string[];
}

// One robot in 2025, or across every 2030 forecast that has it.
function side(views: readonly FlowView[], robot: RobotType, metric: Metric): Side | null {
    const found = views.flatMap((v) => {
        const input = v.inputs.find((i) => i.robot === robot);
        return input ? [{ v, input }] : [];
    });
    const [first, last] = [found[0], found[found.length - 1]];
    if (!first || !last) return null;
    const text = ({ v }: { v: FlowView }) => (amount(v, metric, robot) === null ? "not priced" : both(metric, dollarTotal(v, robot), jointTotal(v, robot))[0].replace(" joints", ""));
    // Forecast counts to two digits: ours are no better than that.
    const units = (n: number) => formatCount(first.v.projected ? Number(n.toPrecision(2)) : n);
    return {
        low: amount(first.v, metric, robot) ?? 0,
        high: amount(last.v, metric, robot) ?? 0,
        text: span(text(first), text(last)),
        robots: `${span(units(first.input.units), units(last.input.units))} robots${amount(first.v, metric, robot) === null ? `, ${jointsText(jointTotal(first.v, robot))}` : ""}`,
        sources: [...new Set(found.flatMap((f) => f.input.sources))],
    };
}

// Every robot type, 2025 over 2030, on one linear scale: AI robotics first,
// the other robots under it for scale.
export function AiRobots({ metric, setMetric }: { metric: Metric; setMetric: (m: Metric) => void }) {
    const row = (robot: RobotType) => ({ robot, now: side([TODAY], robot, metric), later: side(LATER, robot, metric) });
    const groups = [
        { id: "ai", label: "AI robotics", rows: AI_ROBOTS.map(row) },
        { id: "context", label: "Other robots, for scale", rows: CONTEXT.map(row) },
    ];
    const max = Math.max(...groups.flatMap((g) => g.rows.flatMap((r) => [r.now?.high ?? 0, r.later?.high ?? 0])));
    return (
        <section className="ma-section" aria-labelledby="ma-ai">
            <div className="ma-head">
                <h2 id="ma-ai">Where it is heading</h2>
                <InfoTip label="What counts as AI robotics">
                    <span>{AI_ROBOTICS_DEFINITION}</span>
                    <span>{AI_ARMS_NOTE}</span>
                    <span>{CONTEXT_NOTE}</span>
                    <span>Robots shipped times actuators each, at today's flat prices. The 2030 range runs across four humanoid forecasts; factory robots are IFR's 2029 forecast, with cobots at their 2025 share, and quadrupeds are Smart Analytics Global's 2030 forecast.</span>
                </InfoTip>
                <span className="mk-own">our estimate</span>
                <Switch label="Show estimates in" options={METRICS} value={metric} onChange={setMetric} />
            </div>
            <table className="ma-ai">
                <caption>{metric === "usd" ? "Actuators bought in a year, in dollars" : "Actuators bought in a year, in joints"}</caption>
                <thead>
                    <tr>
                        <th scope="col">Robot</th>
                        <th scope="col">{TODAY.year}</th>
                        <th scope="col">
                            2030 <ProjectedTag />
                        </th>
                    </tr>
                </thead>
                {groups.map((g) => (
                    <tbody key={g.id} className={`is-${g.id}`}>
                        <tr>
                            <th scope="colgroup" colSpan={3}>
                                {g.label}
                            </th>
                        </tr>
                        {g.rows.map((r) => (
                            <tr key={r.robot} style={{ "--hue": FILL[r.robot] } as CSSProperties}>
                                <th scope="row">{scopedLabel(r.robot)}</th>
                                <Cell side={r.now} max={max} />
                                <Cell side={r.later} max={max} projected />
                            </tr>
                        ))}
                    </tbody>
                ))}
            </table>
        </section>
    );
}

function Cell({ side: s, max, projected = false }: { side: Side | null; max: number; projected?: boolean }) {
    if (!s) return <td className="is-none">no forecast found</td>;
    const width = (v: number): CSSProperties => ({ width: `${(v / max) * 100}%` });
    const bar = (v: number, className: string): ReactNode => <i className={className} style={width(v)} />;
    return (
        <td>
            {s.high > 0 && (
                <span className="ma-ai-bar" aria-hidden="true">
                    {s.high > s.low && bar(s.high, "is-high")}
                    {bar(s.low, `pj-fill${projected ? " is-projected" : ""}`)}
                </span>
            )}
            {s.high > 0 ? <b>{s.text}</b> : <span className="ma-unpriced">{s.text}</span>}
            <small>
                {s.robots}
                <Refs ids={s.sources} />
            </small>
        </td>
    );
}
