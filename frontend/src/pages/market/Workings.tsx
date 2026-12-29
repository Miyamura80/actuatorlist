import { FLOW_VIEWS, type FlowView, dollarTotal, exactCount, jointFlows, jointLabel, jointTotal, jointUsd, jointsPerRobot, robotLabel } from "../../../../src/market";
import { usdOr } from "./metric";
import { Refs } from "./sources";

// Units, joints and prices behind one view, with where each comes from.
export function InputsTable({ view }: { view: FlowView }) {
    return (
        <div className="ma-table-wrap">
            <table className="ma-table ma-inputs">
                <thead>
                    <tr>
                        <th scope="col">Robot</th>
                        <th scope="col">Units</th>
                        <th scope="col">Joints each</th>
                        <th scope="col">Per joint</th>
                        <th scope="col">Dollars</th>
                        <th scope="col">Basis</th>
                    </tr>
                </thead>
                <tbody>
                    {view.inputs.map((i) => (
                        <tr key={i.robot}>
                            <th scope="row">{robotLabel(i.robot)}</th>
                            <td>{exactCount(i.units)}</td>
                            <td>{Number(jointsPerRobot(i).toFixed(1))}</td>
                            <td>{i.price.usd === null ? "not priced" : `~${jointUsd(i.price.usd)}`}</td>
                            <td>{usdOr(dollarTotal(view, i.robot))}</td>
                            <td className="ma-basis">
                                {i.unitsNote} {i.jointsNote} {i.price.note}
                                <Refs ids={[...i.sources, ...i.price.sources]} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// Every robot and drive, one column per view: dollars over joints.
export function ViewsTable() {
    const rows = jointFlows(FLOW_VIEWS[0] as FlowView);
    return (
        <div className="ma-table-wrap">
            <table className="ma-table ma-views">
                <thead>
                    <tr>
                        <th scope="col">Robot</th>
                        <th scope="col">Drive</th>
                        {FLOW_VIEWS.map((v) => (
                            <th key={v.id} scope="col">
                                {v.year} {v.projected && `projected, ${v.publisher}`}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={`${r.robot}-${r.joint}`}>
                            <th scope="row">{robotLabel(r.robot)}</th>
                            <td className="ma-basis">{jointLabel(r.joint)}</td>
                            {FLOW_VIEWS.map((v) => {
                                const f = jointFlows(v).find((x) => x.robot === r.robot && x.joint === r.joint);
                                return (
                                    <td key={v.id}>
                                        {f ? (
                                            <>
                                                {usdOr(f.usd)}
                                                <small>{exactCount(f.joints)}</small>
                                            </>
                                        ) : (
                                            "no forecast"
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                    <tr>
                        <th scope="row">Total</th>
                        <td />
                        {FLOW_VIEWS.map((v) => (
                            <td key={v.id}>
                                {usdOr(dollarTotal(v))}
                                <small>{exactCount(jointTotal(v))}</small>
                            </td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
