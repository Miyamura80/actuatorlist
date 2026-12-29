import { type CSSProperties, useState } from "react";
import { useWidth } from "../../components/flows/use-width";
import { ProjectedTag } from "../../components/market/Projected";
import { FundingTreemap } from "../../components/treemap/FundingTreemap";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { FLOW_GAPS, FLOW_VIEWS, type FlowView, type RobotType, SIZE_CHECK, dollarTotal, jointTotal, robotLabel } from "../../../../src/market";
import { METRICS, type Metric, amount, both, jointsText, usdOr } from "./metric";
import { Refs } from "./sources";
import { Switch } from "./Switch";
import { ViewsTable } from "./Workings";
import "../startups.css";

// The startup treemaps' pale fills, one per robot type.
const FILL: Record<RobotType, string> = { humanoid: "#8fb4ff", arm: "#ffc48a", cobot: "#b9f2a1", quadruped: "#d4b8ff", mobile: "#ffb3c7" };
// Names that fit a small tile.
const SHORT: Record<RobotType, string> = { humanoid: "Humanoids", arm: "Arms", cobot: "Cobots", quadruped: "Dogs", mobile: "Mobile" };

const TODAY = FLOW_VIEWS[0] as FlowView;
const LATER = FLOW_VIEWS.slice(1);
const bare = (text: string) => text.replace(" joints", "");
const span = (a: string, b: string) => (a === b ? a : `${a} to ${b}`);

// 2025 and every 2030 forecast at once: one treemap each, all areas on one
// scale, so a map twice the size is twice the amount.
export function Compare({ metric, setMetric }: { metric: Metric; setMetric: (m: Metric) => void }) {
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const sides = FLOW_VIEWS.map((v) => Math.sqrt(amount(v, metric) ?? 0));
    const max = Math.max(...sides);
    const all = sides.reduce((s, x) => s + x, 0);
    // Drawing units per map side: fewer on phones, so tile text stays legible.
    const box = width < 640 ? 300 : 440;
    const share = (v: FlowView) => Math.round(((amount(v, metric, "humanoid") ?? 0) / (amount(v, metric) ?? 1)) * 100);
    const later = LATER.map(share);
    const map = (v: FlowView) => {
        const side = Math.sqrt(amount(v, metric) ?? 0);
        const [first, second] = both(metric, dollarTotal(v), jointTotal(v));
        const W = (side / max) * box;
        return (
            <li key={v.id} style={{ "--row": side / all, "--pair": side / max } as CSSProperties}>
                <p>
                    <span>{v.projected ? v.publisher : "Shipped"}</span>
                    <b>{bare(first)}</b>
                    <small>{metric === "joints" ? `joints, ${second}` : second}</small>
                </p>
                <div className="ma-map">
                    <FundingTreemap
                        id={`market-${v.id}`}
                        caption={v.title}
                        // No tile without an amount: the area is only what adds up to the total.
                        items={v.inputs.flatMap((r) => {
                            const n = amount(v, metric, r.robot);
                            if (n === null) return [];
                            const text = both(metric, dollarTotal(v, r.robot), jointTotal(v, r.robot));
                            return [{ id: r.robot, name: SHORT[r.robot], value: n, valueText: bare(text[0]), color: FILL[r.robot], group: r.robot, title: `${robotLabel(r.robot)}, ${text.join(", ")}`, logo: false }];
                        })}
                        turnLabels
                        projected={v.projected}
                        W={W}
                        H={W}
                        grouped={false}
                        focus={focus}
                        setFocus={setFocus}
                    />
                </div>
            </li>
        );
    };
    return (
        <section className="ma-section" aria-labelledby="ma-compare">
            <div className="ma-head">
                <h2 id="ma-compare">2025 against 2030</h2>
                <InfoTip label="About this comparison">
                    <span>Robots shipped times joints per robot, at today's flat prices. Each 2030 map uses one publisher's humanoid forecast; factory robots are IFR's 2029 forecast in all four.</span>
                    {SIZE_CHECK.map((s) => (
                        <span key={s}>{s}</span>
                    ))}
                </InfoTip>
                <span className="mk-own">our estimate</span>
                <Switch label="Show estimates in" options={METRICS} value={metric} onChange={setMetric} />
            </div>
            <p className="ma-lead">
                Humanoids go from <b>{share(TODAY)}%</b> of the {metric === "usd" ? "priced total" : "joints"} to a projected <b>{span(`${Math.min(...later)}%`, `${Math.max(...later)}%`)}</b>, depending on the forecast. <small>Bigger map, bigger total.</small>
            </p>
            <div className="ma-compare" ref={ref}>
                <div className="ma-group">
                    <h3>{TODAY.year}</h3>
                    <ul>{map(TODAY)}</ul>
                </div>
                <div className="ma-group pj-zone">
                    <h3>
                        2030 <ProjectedTag />
                    </h3>
                    <ul>{LATER.map(map)}</ul>
                </div>
            </div>
            <table className="ma-key">
                <thead>
                    <tr>
                        <th scope="col">Robot</th>
                        <th scope="col">{TODAY.year}</th>
                        <th scope="col">
                            2030 <ProjectedTag />
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {[...TODAY.inputs].reverse().map(({ robot, price }) => {
                        const future = LATER.flatMap((v) => (v.inputs.some((i) => i.robot === robot) ? [bare(both(metric, dollarTotal(v, robot), jointTotal(v, robot))[0])] : []));
                        const left = metric === "usd" && price.usd === null;
                        const now = jointTotal(TODAY, robot);
                        return (
                            <tr key={robot} className={focus && focus !== robot ? "is-dim" : undefined} style={{ "--hue": FILL[robot] } as CSSProperties}>
                                <th scope="row">{robotLabel(robot)}</th>
                                <td>
                                    {!left && <i className="pj-fill" />}
                                    {left ? `not priced, ${jointsText(now)}` : bare(both(metric, dollarTotal(TODAY, robot), now)[0])}
                                </td>
                                <td>
                                    {future[0] ? (
                                        <>
                                            <i className="pj-fill is-projected" />
                                            {span(future[0], future[future.length - 1] ?? "")}
                                        </>
                                    ) : (
                                        "no forecast found"
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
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
