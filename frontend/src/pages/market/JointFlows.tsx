import { useState } from "react";
import { ValueSankey } from "../../components/flows/ValueSankey";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { FLOW_GAPS, FLOW_VIEWS, type FlowView, exactCount, formatCount, jointFlows, jointLabel, jointTotal, jointsPerRobot, missingRobots, robotLabel } from "../../../../src/market";
import { Refs } from "./sources";
import { Switch } from "./Switch";

const share = (v: FlowView) => `${Math.round((jointTotal(v, "humanoid") / jointTotal(v)) * 100)}%`;

// Drive type to robot type, in joints per year, with the inputs of the lit
// view in a fold below.
export function JointFlows() {
    const [id, setId] = useState<FlowView["id"]>("today");
    const view = FLOW_VIEWS.find((v) => v.id === id) ?? (FLOW_VIEWS[0] as FlowView);
    const missing = missingRobots(view);
    const flows = jointFlows(view);
    const nodes = [
        ...[...new Set(flows.map((f) => f.joint))].map((j) => ({ id: `joint-${j}`, label: jointLabel(j) })),
        ...view.inputs.map((i) => ({ id: `robot-${i.robot}`, label: robotLabel(i.robot) })),
    ];
    const links = flows.map((f) => ({ source: `joint-${f.joint}`, target: `robot-${f.robot}`, value: f.joints }));
    return (
        <section className="ma-section" aria-labelledby="ma-flows">
            <div className="ma-head">
                <h2 id="ma-flows">Which robots they go into</h2>
                <InfoTip label="About this estimate">
                    <span>Robots shipped times joints per robot. No publisher splits this, so we worked it out from cited inputs.</span>
                    {missing.length > 0 && <span>Quadrupeds and mobile robots are missing in 2030 because we found no forecast for them, so the humanoid share leans high.</span>}
                </InfoTip>
                <span className="mk-own">our estimate</span>
            </div>
            <Switch label="Year" options={FLOW_VIEWS} value={id} onChange={setId} />
            <p className="ma-lead">
                Humanoids take <b>{share(view)}</b> of the robot joints counted here.{" "}
                {missing.length > 0 && <small>Not counted: {missing.map((r) => robotLabel(r).toLowerCase()).join(", ")}.</small>}
            </p>
            <ValueSankey key={view.id} nodes={nodes} links={links} label={view.title} unit="joints" format={formatCount} height={440} orientation="horizontal" />
            <Fold title="How we got there" count={view.inputs.length}>
                <div className="ma-table-wrap">
                    <table className="ma-table">
                        <thead>
                            <tr>
                                <th scope="col">Robot</th>
                                <th scope="col">Units</th>
                                <th scope="col">Joints each</th>
                                <th scope="col">Joints</th>
                                <th scope="col">Basis</th>
                            </tr>
                        </thead>
                        <tbody>
                            {view.inputs.map((i) => (
                                <tr key={i.robot}>
                                    <th scope="row">{robotLabel(i.robot)}</th>
                                    <td>{exactCount(i.units)}</td>
                                    <td>{Number(jointsPerRobot(i).toFixed(1))}</td>
                                    <td>{exactCount(jointTotal(view, i.robot))}</td>
                                    <td className="ma-basis">
                                        {i.unitsNote} {i.jointsNote}
                                        <Refs ids={i.sources} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="ma-table-wrap">
                    <table className="ma-table ma-flow-table">
                        <thead>
                            <tr>
                                <th scope="col">Drive</th>
                                <th scope="col">Goes into</th>
                                <th scope="col">Joints</th>
                            </tr>
                        </thead>
                        <tbody>
                            {flows.map((f) => (
                                <tr key={`${f.joint}-${f.robot}`}>
                                    <th scope="row">{jointLabel(f.joint)}</th>
                                    <td>{robotLabel(f.robot)}</td>
                                    <td>{exactCount(f.joints)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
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
