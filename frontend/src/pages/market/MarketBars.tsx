import { type CSSProperties, useState } from "react";
import { ProjectedTag } from "../../components/market/Projected";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { AI_ARMS_NOTE, AI_ROBOTICS_DEFINITION, ARMS, ARM_RACE, CONTEXT_NOTE, FLOW_GAPS, FLOW_VIEWS, type FlowView, type RobotType, SIZE_CHECK, armsAhead, armsTotal, dollarTotal, formatCount, humanoidTotal, isAiRobot, jointTotal, roughUsd, scopedLabel } from "../../../../src/market";
import { ArmRace } from "./ArmRace";
import { FILL } from "./fills";
import { METRICS, type Metric, amount, both, usdOr } from "./metric";
import { Refs } from "./sources";
import { Switch } from "./Switch";
import { ViewsTable } from "./Workings";

const TODAY = FLOW_VIEWS[0] as FlowView;
const LATER = FLOW_VIEWS.slice(1);
// From the top of a bar down. Robot arms sit at the bottom, where they are the
// same height in every 2030 bar, so the humanoids on top compare directly.
const STACK: readonly RobotType[] = ["humanoid", "quadruped", "mobile", ...ARMS];
// Height of the tallest bar, and the least a segment needs for one or two lines.
const PLOT = 340;
const ONE_LINE = 18;
const TWO_LINES = 42;

const bare = (text: string) => text.replace(" joints", "");
const percent = (v: number) => `${v > 0 && v < 0.01 ? "<1" : Math.round(v * 100)}%`;
const name = (v: FlowView) => (v.projected ? `${v.year} projected, ${v.publisher}` : `${v.year}, shipped`);
const total = (v: FlowView, m: Metric) => amount(v, m) ?? 0;
const short = (m: Metric, v: number) => (m === "usd" ? roughUsd(v) : formatCount(v));
const text = (v: FlowView, m: Metric, r?: RobotType) => bare(both(m, dollarTotal(v, r), jointTotal(v, r))[0]);

// 2025 beside every 2030 forecast: one stacked bar each, all on one scale.
export function MarketBars({ metric, setMetric }: { metric: Metric; setMetric: (m: Metric) => void }) {
    const [picked, setPicked] = useState(TODAY.id);
    const shown = FLOW_VIEWS.find((v) => v.id === picked) ?? TODAY;
    const max = Math.max(...FLOW_VIEWS.map((v) => total(v, metric)));
    const share = (v: FlowView) => armsTotal(v, metric) / total(v, metric);
    const bar = (v: FlowView) => (
        <li key={v.id}>
            <button
                type="button"
                className={v.projected ? "is-projected" : undefined}
                aria-pressed={v.id === shown.id}
                aria-label={`${name(v)}: ${text(v, metric)} in total, ${percent(share(v))} robot arms`}
                onClick={() => setPicked(v.id)}
                onFocus={() => setPicked(v.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(v.id)}
            >
                <b>{text(v, metric)}</b>
                <small>{percent(share(v))} arms</small>
                {STACK.map((r) => {
                    const n = amount(v, metric, r);
                    if (!n || !v.inputs.some((i) => i.robot === r)) return null;
                    const height = (n / max) * PLOT;
                    return (
                        <span key={r} className="ma-seg" data-robot={r} style={{ height, "--hue": FILL[r] } as CSSProperties}>
                            {height >= ONE_LINE && <b>{text(v, metric, r)}</b>}
                            {height >= TWO_LINES && <i>{percent(n / total(v, metric))}</i>}
                        </span>
                    );
                })}
                <span className="ma-bar-name">{v.projected ? v.publisher : "Shipped"}</span>
            </button>
        </li>
    );
    return (
        <section className="ma-section" aria-labelledby="ma-bars">
            <div className="ma-head">
                <h2 id="ma-bars">Where it is heading</h2>
                <InfoTip label="About these bars">
                    <span>{AI_ROBOTICS_DEFINITION}</span>
                    <span>{AI_ARMS_NOTE}</span>
                    <span>{CONTEXT_NOTE}</span>
                    <span>Robots shipped times actuators each, at today's flat prices. Each 2030 bar uses one publisher's humanoid forecast. The rest is the same in all of them: IFR's 2029 forecast for factory robots, cobots included, and Smart Analytics Global's for quadrupeds.</span>
                    {SIZE_CHECK.map((s) => (
                        <span key={s}>{s}</span>
                    ))}
                </InfoTip>
                <span className="mk-own">our estimate</span>
                <Switch label="Show estimates in" options={METRICS} value={metric} onChange={setMetric} />
            </div>
            <p className="ma-lead">
                Robot arms take <b>{short(metric, armsTotal(TODAY, metric))}</b> {metric === "usd" ? "of actuators" : "joints"} today, humanoids <b>{short(metric, humanoidTotal(TODAY, metric))}</b>. Around 2030 arms reach a projected <b>{short(metric, armsTotal(LATER[0] as FlowView, metric))}</b>, ahead of humanoids in <b>{armsAhead(metric)} of {ARM_RACE.length}</b> forecasts.
            </p>
            <div className="ma-bars">
                <div className="ma-bars-now">
                    <h3>{TODAY.year}</h3>
                    <ul>{bar(TODAY)}</ul>
                </div>
                <div className="ma-bars-later">
                    <h3>
                        2030 <ProjectedTag />
                    </h3>
                    <ul>{LATER.map(bar)}</ul>
                </div>
                <Key view={shown} metric={metric} />
            </div>
            <ArmRace metric={metric} />
            <Fold title="Every figure" count={FLOW_VIEWS.length} headline={`${usdOr(dollarTotal(TODAY))} in 2025`}>
                <ViewsTable />
                <p className="ma-note">
                    Sources <Refs ids={[...new Set(FLOW_VIEWS.flatMap((v) => v.inputs.flatMap((i) => [...i.sources, ...i.price.sources])))]} />
                </p>
                <p className="ma-note">Left out:</p>
                <ul className="ma-gaps">
                    {FLOW_GAPS.map((g) => (
                        <li key={g}>{g}</li>
                    ))}
                </ul>
            </Fold>
        </section>
    );
}

// The colour key, which also reads out the bar being pointed at: thin
// segments have no room for their own number.
function Key({ view, metric }: { view: FlowView; metric: Metric }) {
    const row = (r: RobotType) => {
        const input = view.inputs.find((i) => i.robot === r);
        const n = input ? amount(view, metric, r) : null;
        return (
            <tr key={r} className={ARMS.includes(r) ? "is-part" : isAiRobot(r) ? undefined : "is-context"}>
                <th scope="row">
                    <i style={{ background: FILL[r] }} />
                    {scopedLabel(r)}
                    {input && (
                        <small>
                            {formatCount(view.projected ? Number(input.units.toPrecision(2)) : input.units)} robots
                            <Refs ids={input.sources} />
                        </small>
                    )}
                </th>
                <td>
                    {input ? n === null ? "not priced" : <b>{text(view, metric, r)}</b> : "no forecast"}
                    {n !== null && <small>{percent(n / total(view, metric))}</small>}
                </td>
            </tr>
        );
    };
    return (
        <table className="ma-key">
            <caption aria-live="polite">{name(view)}</caption>
            <tbody>
                {STACK.filter((r) => !ARMS.includes(r)).map(row)}
                <tr>
                    <th scope="row">Robot arms</th>
                    <td>
                        <b>{short(metric, armsTotal(view, metric))}</b>
                        <small>{percent(armsTotal(view, metric) / total(view, metric))}</small>
                    </td>
                </tr>
                {ARMS.map(row)}
            </tbody>
        </table>
    );
}
