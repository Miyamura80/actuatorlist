import { type CSSProperties, useMemo, useState } from "react";
import { ValueSankey } from "../../components/flows/ValueSankey";
import { ProjectedTag } from "../../components/market/Projected";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { CROSS_CHECK, DEFAULT_HUMANOIDS, DRIVER_CHARTS, FACTORY, FACTORY_JOINTS_EACH, FACTORY_PRICE, HUMANOID_DESIGNS, HUMANOID_JOINTS, HUMANOID_POINTS, HUMANOID_STOPS, JOINT_SHORT, OVERTAKE, PRICE_CHECK, RV_NOTE, bottomUp, exactCount, formatCount, formatTimes, jointFlows, jointTotal, jointUsd, robotLabel, roughUsd, scenario, unpricedRobots } from "../../../../src/market";
import { type Metric, both, jointsText, usdOr } from "./metric";
import { Projection } from "./Projection";
import { InputsTable } from "./Workings";
import { Refs } from "./sources";

const LAST = HUMANOID_STOPS.length - 1;
// Buttons for the 2025 count and the forecasts from 2030; the 2026 ones are in the fold.
const PRESETS = HUMANOID_POINTS.filter((p) => p.year !== 2026);

// Where a count sits on the track, between its two nearest stops.
function trackPosition(v: number): number {
    const next = HUMANOID_STOPS.findIndex((s) => s >= v);
    const [a, b] = [HUMANOID_STOPS[next - 1] ?? v, HUMANOID_STOPS[next] ?? v];
    const part = a === b ? 0 : Math.log(v / a) / Math.log(b / a);
    return (next - 1 + part) / LAST;
}

// The whole sum is one closed fold; its row gives the result.
export function Drivers({ metric }: { metric: Metric }) {
    const [humanoids, setHumanoids] = useState(DEFAULT_HUMANOIDS);
    const sum = bottomUp(humanoids);
    const mark = OVERTAKE[metric];
    // A count that has shipped is not a what-if.
    const shipped = HUMANOID_POINTS.some((p) => !p.projected && p.humanoids === humanoids);
    return (
        <Fold
            className="ma-drivers"
            title={
                <span id="ma-drivers" role="heading" aria-level={2}>
                    What drives it
                </span>
            }
            headline={`If ${formatCount(humanoids)} humanoids ship: ~${metric === "usd" ? `${roughUsd(sum.usd)} of` : formatCount(sum.actuators)} actuators`}
        >
            <div className="ma-head">
                <ProjectedTag>What if</ProjectedTag>
                <span className="mk-own">our estimate</span>
                <InfoTip label="About this sum">
                    <span>Robots shipped in one year, not robots in use.</span>
                    <span>
                        <b>Actuators each</b> is the median of the {HUMANOID_DESIGNS.robots} designs on our humanoids page. {HUMANOID_DESIGNS.handsNote}
                    </span>
                    <span>
                        <b>Humanoid price</b> is Bank of America's 2030 parts cost, ${exactCount(CROSS_CHECK.perRobot)} of actuators per robot, also without hands. Spread over {HUMANOID_JOINTS} actuators.
                    </span>
                    <span>
                        <b>Factory joint price.</b> {FACTORY_PRICE.note}
                    </span>
                    <span>Prices stay flat however many robots ship.</span>
                </InfoTip>
            </div>

            <div className="ma-slider">
                <label htmlFor="ma-humanoids">
                    If this many humanoids ship in a year <output htmlFor="ma-humanoids">{exactCount(humanoids)}</output>
                </label>
                <div className="ma-track">
                    <input
                        id="ma-humanoids"
                        type="range"
                        min={0}
                        max={LAST}
                        step={1}
                        value={HUMANOID_STOPS.indexOf(humanoids)}
                        aria-valuetext={`${exactCount(humanoids)} humanoids, ${formatCount(sum.actuators)} actuators, about ${roughUsd(sum.usd)}`}
                        onChange={(e) => setHumanoids(HUMANOID_STOPS[Number(e.currentTarget.value)] ?? DEFAULT_HUMANOIDS)}
                    />
                    <span className="ma-overtake" style={{ "--at": trackPosition(mark) } as CSSProperties}>
                        level with factory robots at {formatCount(Number(mark.toPrecision(2)))}
                    </span>
                </div>
                <ul className="ma-presets" aria-label="Published counts">
                    {PRESETS.map((p) => (
                        <li key={p.id}>
                            <button type="button" className={p.projected ? "pj-zone" : undefined} aria-pressed={p.humanoids === humanoids} onClick={() => setHumanoids(p.humanoids)}>
                                <b>{formatCount(p.humanoids)}</b> {p.year}
                                {p.projected ? " projected" : ""}, {p.publisher}
                            </button>
                            <Refs ids={p.sources} />
                        </li>
                    ))}
                </ul>
            </div>

            <Chain sum={sum} metric={metric} shipped={shipped} />
            <p className="ma-result">
                If <b>{formatCount(humanoids)}</b> humanoids ship in a year, they need about <b>{formatCount(sum.actuators)}</b> actuators, {formatTimes(sum.timesFactory)} times what factory robots took in 2025. They are worth about <b>{roughUsd(sum.usd)}</b>, {formatTimes(sum.timesFactoryUsd)} times the factory robots' {roughUsd(FACTORY.usd)}.
            </p>
            <Drives humanoids={humanoids} metric={metric} shipped={shipped} />

            <Fold title="How we got there" headline={`${jointUsd(FACTORY_PRICE.usd ?? 0)} per factory joint, ${jointUsd(CROSS_CHECK.perRobot / HUMANOID_JOINTS)} per humanoid joint`}>
                <Points />
                <InputsTable view={scenario(humanoids)} />
                <p className="ma-note">{PRICE_CHECK}</p>
            </Fold>
            <h3 className="ma-sub">Published forecasts</h3>
            {DRIVER_CHARTS.map((c) => (
                <Projection key={c.id} chart={c} />
            ))}
        </Fold>
    );
}

// The two sums, one row each, with the results as bars on one scale.
function Chain({ sum, metric, shipped }: { sum: ReturnType<typeof bottomUp>; metric: Metric; shipped: boolean }) {
    const rows = [
        { id: "humanoid", name: shipped ? "Humanoids, 2025" : "Humanoids, what if", robots: sum.humanoids, each: HUMANOID_JOINTS, spread: `${HUMANOID_DESIGNS.low} to ${HUMANOID_DESIGNS.high} by design`, joints: sum.actuators, price: CROSS_CHECK.perRobot / HUMANOID_JOINTS, usd: sum.usd },
        { id: "factory", name: "Factory robots, 2025", robots: FACTORY.robots, each: FACTORY_JOINTS_EACH, spread: "six-axis arms", joints: FACTORY.actuators, price: FACTORY_PRICE.usd ?? 0, usd: FACTORY.usd },
    ];
    const max = Math.max(...rows.map((r) => r[metric]));
    return (
        <ul className="ma-chain">
            {rows.map((r) => (
                <li key={r.id} className={r.id === "humanoid" ? "is-humanoid" : undefined}>
                    <span className="ma-chain-name">{r.name}</span>
                    <span className="ma-term">
                        <b>{formatCount(r.robots)}</b> robots
                    </span>
                    <span className="ma-step">
                        <span className="ma-op">×</span>
                        <span className="ma-term">
                            <b>{r.each}</b> actuators each <small>{r.spread}</small>
                        </span>
                    </span>
                    <span className="ma-step">
                        <span className="ma-op">=</span>
                        <span className={`ma-term${metric === "joints" ? " is-lit" : ""}`}>
                            <b>{formatCount(r.joints)}</b> actuators
                        </span>
                    </span>
                    <span className="ma-step">
                        <span className="ma-op">×</span>
                        <span className="ma-term">
                            <b>~{jointUsd(r.price)}</b> each
                        </span>
                    </span>
                    <span className="ma-step">
                        <span className="ma-op">=</span>
                        <span className={`ma-term${metric === "usd" ? " is-lit" : ""}`}>
                            <b>{roughUsd(r.usd)}</b> a year
                        </span>
                    </span>
                    <span className="ma-chain-bar">
                        <i className={`pj-fill${r.id === "humanoid" && !shipped ? " is-projected" : ""}`} style={{ width: `${(r[metric] / max) * 100}%` }} />
                    </span>
                </li>
            ))}
        </ul>
    );
}

interface Cell {
    usd: number | null;
    joints: number;
    partial: boolean;
}

// Robots to drive types in that year.
function Drives({ humanoids, metric, shipped }: { humanoids: number; metric: Metric; shipped: boolean }) {
    const { nodes, links, view, cells } = useMemo(() => {
        const v = scenario(humanoids);
        const flows = jointFlows(v).filter((f) => metric === "joints" || f.usd !== null);
        const totals = new Map<string, Cell>();
        const add = (id: string, usd: number | null, joints: number) => {
            const t = totals.get(id) ?? { usd: null, joints: 0, partial: false };
            totals.set(id, { usd: usd === null ? t.usd : (t.usd ?? 0) + usd, joints: t.joints + joints, partial: t.partial || (t.joints > 0 && (usd === null) !== (t.usd === null)) });
        };
        for (const f of flows) {
            add(`robot-${f.robot}`, f.usd, f.joints);
            add(`joint-${f.joint}`, f.usd, f.joints);
            add(`robot-${f.robot}>joint-${f.joint}`, f.usd, f.joints);
        }
        return {
            view: v,
            cells: totals,
            nodes: [...v.inputs.filter((i) => flows.some((f) => f.robot === i.robot)).map((i) => ({ id: `robot-${i.robot}`, label: robotLabel(i.robot) })), ...[...new Set(flows.map((f) => f.joint))].map((j) => ({ id: `joint-${j}`, label: JOINT_SHORT[j] }))],
            links: flows.map((f) => ({ source: `robot-${f.robot}`, target: `joint-${f.joint}`, value: metric === "usd" ? (f.usd ?? 0) : f.joints })),
        };
    }, [humanoids, metric]);
    // The other number; a "+" where only some of the node's joints are priced.
    const second = (id: string) => {
        const c = cells.get(id);
        // The robot already says it is not priced; its drive need not.
        if (c?.usd === null && id.startsWith("joint-")) return "";
        return c ? `${both(metric, c.usd, c.joints)[1]}${metric === "joints" && c.partial ? "+" : ""}` : "";
    };
    const left = metric === "usd" ? unpricedRobots(view) : [];
    return (
        <div className={`ma-drives${shipped ? "" : " pj-zone"}`}>
            <h3>Which robots take which drives {!shipped && <ProjectedTag>What if</ProjectedTag>}</h3>
            <ValueSankey
                nodes={nodes}
                links={links}
                label={metric === "usd" ? "Priced joints in that year" : "Joints in that year"}
                unit="joints"
                format={metric === "usd" ? roughUsd : formatCount}
                linkText={(s, t) => {
                    const c = cells.get(`${s}>${t}`);
                    return c ? both(metric, c.usd, c.joints).join(", ") : "";
                }}
                renderNode={(n) => <Second text={second(n.id)} />}
                keepOrder
                height={500}
                orientation="horizontal"
            />
            <p className="ma-note">
                {left.length > 0 && (
                    <>
                        <b>Not priced, so left out of these dollars:</b> {left.map((r) => `${robotLabel(r).toLowerCase()} (${jointsText(jointTotal(view, r))})`).join(" and ")}.{" "}
                    </>
                )}
                {metric === "usd" ? RV_NOTE : "A + marks joints that are only partly priced."} Robots other than humanoids stay at their 2025 count.
            </p>
        </div>
    );
}

// A node's other number; phones drop the word "joints" to keep labels apart.
function Second({ text }: { text: string }) {
    const n = text.replace(" joints", "");
    return (
        <span className="ma-second">
            {n}
            {n !== text && <i> joints</i>}
        </span>
    );
}

// The sum at every published count.
function Points() {
    return (
        <div className="ma-table-wrap">
            <table className="ma-table">
                <thead>
                    <tr>
                        <th scope="col">Humanoids in a year</th>
                        <th scope="col">Published by</th>
                        <th scope="col">Actuators</th>
                        <th scope="col">× factory robots</th>
                        <th scope="col">Dollars</th>
                        <th scope="col">× factory robots</th>
                    </tr>
                </thead>
                <tbody>
                    {HUMANOID_POINTS.map((p) => {
                        const b = bottomUp(p.humanoids);
                        return (
                            <tr key={p.id}>
                                <th scope="row">{exactCount(p.humanoids)}</th>
                                <td className="ma-basis">
                                    {p.publisher}, {p.year}
                                    {p.projected && " projected"}
                                    <Refs ids={p.sources} />
                                </td>
                                <td>{exactCount(b.actuators)}</td>
                                <td>{formatTimes(b.timesFactory)}</td>
                                <td>{usdOr(b.usd)}</td>
                                <td>{formatTimes(b.timesFactoryUsd)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
