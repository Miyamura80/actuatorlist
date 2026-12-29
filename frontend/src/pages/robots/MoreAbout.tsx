import { CompanyLogo } from "../../components/CompanyLogo";
import { RobotFacts } from "../../components/robots/RobotFacts";
import { Fold } from "../../components/ui/Fold";
import { num } from "../../lib/format";
import { ROBOT_CREDIT, ROBOT_MOTORS } from "../../lib/robots";
import type { Robot } from "../../types";
import { moreFacts } from "./robot-figures";

const torque = (v: number | null) => (v == null ? "–" : num(v, v < 1 ? 2 : 0));

function Loadout({ robot }: { robot: Robot }) {
    if (robot.joints.length === 0) return null;
    return (
        <div className="rb-loadout">
            <table>
                <thead>
                    <tr><th scope="col">Joint</th><th scope="col">Motor</th><th scope="col">Count</th><th scope="col">Rated, N·m</th><th scope="col">Peak, N·m</th><th scope="col">Gear ratio</th></tr>
                </thead>
                <tbody>
                    {robot.joints.map((j) => {
                        const m = j.motor ? ROBOT_MOTORS[j.motor] : undefined;
                        return (
                            <tr key={j.role}>
                                <th scope="row">{j.role}</th>
                                <td>{m?.name ?? "Not named"}</td>
                                <td>{j.count}</td>
                                <td>{torque(m?.rated_torque_nm ?? null)}</td>
                                <td>{torque(m?.peak_torque_nm ?? null)}</td>
                                <td>{m?.gear_ratio ?? "–"}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

// Everything else published about the robot, folded until asked for.
export function MoreAbout({ robot }: { robot: Robot }) {
    return (
        <Fold title={`More about ${robot.name}`} className="rb-more">
            <p>{robot.summary}</p>
            <RobotFacts robot={robot} />
            <dl className="rb-facts">
                {moreFacts(robot).map((f) => (
                    <div key={f.label}>
                        <dt>{f.label}</dt>
                        <dd>{f.text}{f.note && <small> {f.note}</small>}</dd>
                    </div>
                ))}
            </dl>
            <Loadout robot={robot} />
            {robot.runtime_note && <p>Runtime: {robot.runtime_note}</p>}
            {robot.notes && <p>{robot.notes}</p>}
            {robot.product_url && (
                <a href={robot.product_url} target="_blank" rel="noopener noreferrer">Product page →</a>
            )}
        </Fold>
    );
}

export function SourceNote() {
    return (
        <p className="robot-credit">
            YAM actuator loadout compiled with info from {ROBOT_CREDIT.name} (
            <a href={ROBOT_CREDIT.org_url} target="_blank" rel="noopener noreferrer" className="with-logo">
                <CompanyLogo name={ROBOT_CREDIT.org} size={14} />
                {ROBOT_CREDIT.org}
            </a>
            ), which uses the YAM arms. Arm specs from i2rt.com, doc.i2rt.com and Damiao datasheets. Humanoid lineup via{" "}
            <a href="https://humanoids.fyi/" target="_blank" rel="noopener noreferrer">humanoids.fyi</a>, specs from each
            maker's own pages. Quadruped specs from maker pages, spec sheets, launch coverage and retailer listings; a joint
            reads "Motor not named" when no source names its motor.
        </p>
    );
}
