import { type CSSProperties, useState } from "react";
import { ProjectedTag } from "../../components/market/Projected";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { AI_ARMS_NOTE, AI_ROBOTICS_DEFINITION, ARMS, ARM_RANGE_NOTE, CONTEXT_NOTE, FLOW_GAPS, FLOW_VIEWS, type FlowView, MIDDLE_VIEW, type RangePoint, type RobotType, SIZE_CHECK, armRange, armsTotal, dollarTotal, formatCount, humanoidRange, humanoidTotal, isAiRobot, jointTotal, roughUsd, scopedLabel } from "../../../../src/market";
import { ArmRace } from "./ArmRace";
import { FILL } from "./fills";
import { METRICS, type Metric, amount, both, usdOr } from "./metric";
import { Refs } from "./sources";
import { Switch } from "./Switch";
import { Forecasters, Whisker } from "./Whisker";
import { ViewsTable } from "./Workings";

const TODAY = FLOW_VIEWS[0] as FlowView;
const VIEWS = [TODAY, MIDDLE_VIEW];
// From the top of a bar down, robot arms at the base.
const STACK: readonly RobotType[] = ["humanoid", "quadruped", "mobile", ...ARMS];
// Height up to the highest forecast, and the least a segment needs for one or two lines.
const PLOT = 340;
const ONE_LINE = 18;
const TWO_LINES = 42;

const bare = (text: string) => text.replace(" joints", "");
const percent = (v: number) => `${v > 0 && v < 0.01 ? "<1" : Math.round(v * 100)}%`;
const name = (v: FlowView) => (v.projected ? `${v.year} projected, ${v.publisher}` : `${v.year}, shipped`);
const total = (v: FlowView, m: Metric) => amount(v, m) ?? 0;
const short = (m: Metric, v: number) => (m === "usd" ? roughUsd(v) : formatCount(v));
const span = (m: Metric, points: readonly RangePoint[]) => [points[0], points.at(-1)].map((p) => short(m, p?.amount ?? 0)).join(" to ");
const text = (v: FlowView, m: Metric, r?: RobotType) => bare(both(m, dollarTotal(v, r), jointTotal(v, r))[0]);

// 2025 beside 2030 at the middle forecasts, with an error bar for each robot
// that has more than one. Both bars share one scale.
export function MarketBars({ metric, setMetric }: { metric: Metric; setMetric: (m: Metric) => void }) {
    const [picked, setPicked] = useState(MIDDLE_VIEW.id);
    const [who, setWho] = useState<"arms" | "humanoids">("humanoids");
    const shown = VIEWS.find((v) => v.id === picked) ?? MIDDLE_VIEW;
    const ranges = {
        arms: { label: "Robot arms", points: armRange(metric), hue: FILL.arm, base: 0, at: "56%" },
        humanoids: { label: "Humanoids", points: humanoidRange(metric), hue: FILL.humanoid, base: total(MIDDLE_VIEW, metric) - humanoidTotal(MIDDLE_VIEW, metric), at: "80%" },
    };
    const max = ranges.humanoids.base + (ranges.humanoids.points.at(-1)?.amount ?? 0);
    const scale = PLOT / max;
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
                    const height = n * scale;
                    return (
                        <span key={r} className="ma-seg" data-robot={r} style={{ height, "--hue": FILL[r] } as CSSProperties}>
                            {height >= ONE_LINE && <b>{text(v, metric, r)}</b>}
                            {height >= TWO_LINES && <i>{percent(n / total(v, metric))}</i>}
                        </span>
                    );
                })}
                <span className="ma-bar-name">{v.projected ? "Middle forecasts" : "Shipped"}</span>
            </button>
            {v.projected &&
                (["arms", "humanoids"] as const).map((k) => {
                    const { base, ...r } = ranges[k];
                    return (
                        <Whisker
                            key={k}
                            {...r}
                            base={base * scale}
                            scale={scale}
                            text={(n) => short(metric, n)}
                            active={who === k}
                            onPick={() => {
                                setWho(k);
                                setPicked(v.id);
                            }}
                        />
                    );
                })}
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
                    <span>Robots shipped times actuators each, at today's flat prices. The 2030 bar uses the middle forecast for arms and for humanoids. The error bars run from the lowest forecast to the highest, and each dot is one publisher.</span>
                    <span>{ARM_RANGE_NOTE} Quadrupeds have one forecast, Smart Analytics Global's.</span>
                    {SIZE_CHECK.map((s) => (
                        <span key={s}>{s}</span>
                    ))}
                </InfoTip>
                <span className="mk-own">our estimate</span>
                <Switch label="Show estimates in" options={METRICS} value={metric} onChange={setMetric} />
            </div>
            <p className="ma-lead">
                Robot arms take <b>{short(metric, armsTotal(TODAY, metric))}</b> {metric === "usd" ? "of actuators" : "joints"} today, humanoids <b>{short(metric, humanoidTotal(TODAY, metric))}</b>. Around 2030, forecasts put arms at <b>{span(metric, ranges.arms.points)}</b> and humanoids at <b>{span(metric, ranges.humanoids.points)}</b>.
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
                    <ul>{bar(MIDDLE_VIEW)}</ul>
                </div>
                <Key view={shown} metric={metric} ranges={{ arms: span(metric, ranges.arms.points), humanoids: span(metric, ranges.humanoids.points) }} />
            </div>
            <Forecasters {...ranges[who]} text={(n) => short(metric, n)} />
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
function Key({ view, metric, ranges }: { view: FlowView; metric: Metric; ranges: Record<"arms" | "humanoids", string> }) {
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
                    {view.projected && r === "humanoid" && <small>{ranges.humanoids}</small>}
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
                        {view.projected && <small>{ranges.arms}</small>}
                    </td>
                </tr>
                {ARMS.map(row)}
            </tbody>
        </table>
    );
}
