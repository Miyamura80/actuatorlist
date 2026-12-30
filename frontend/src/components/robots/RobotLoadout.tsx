import { makerOf } from "../../../../src/brands";
import { num } from "../../lib/format";
import { actuatorHref, ROBOT_MOTORS, motorCount } from "../../lib/robots";
import type { Robot } from "../../types";
import { CompanyLogo } from "../CompanyLogo";
import { Fold } from "../ui/Fold";
import { PanelLink } from "../ui/PanelLink";

// Whole N·m for joint motors, but keep two places for hobby servos under 1 N·m,
// which would otherwise round to 0 or 1.
function torque(v: number | null): string {
    return num(v, v != null && v < 1 ? 2 : 0);
}

// "25 motors, 5 types", so the closed list still says something.
function headline(robot: Robot): string {
    const types = new Set(robot.joints.map((j) => j.motor).filter(Boolean)).size;
    const total = motorCount(robot);
    return `${total} ${total === 1 ? "motor" : "motors"}, ${types === 0 ? "not named" : `${types} ${types === 1 ? "type" : "types"}`}`;
}

interface Props {
    robot: Robot;
    defaultOpen?: boolean;
    onOpen: (actuatorId: string) => void;
}

// Which motor drives each joint.
function MotorList({ robot, onOpen }: Omit<Props, "defaultOpen">) {
    if (robot.joints.length === 0) return <p className="motor-unknown">Per-joint motor list not published yet.</p>;
    const joints = robot.joints.map((j) => ({ ...j, motor: j.motor ? ROBOT_MOTORS[j.motor] : undefined }));
    return (
        <ul className="motor-list">
            {joints.map((j) => {
                const id = j.motor?.actuator_id;
                return (
                    <li key={j.role} className="motor-row">
                        <span className="motor-id">
                            {j.motor && makerOf(j.motor.brand) !== makerOf(robot.brand) && (
                                <CompanyLogo name={makerOf(j.motor.brand)} standalone />
                            )}
                            {!j.motor ? (
                                <span className="motor-name" data-unnamed="true">
                                    {j.count}× motor not named
                                </span>
                            ) : id ? (
                                <PanelLink className="motor-name" data-catalog="true" href={actuatorHref(id)} onOpen={() => onOpen(id)}>
                                    {j.count}× {j.motor.name}
                                </PanelLink>
                            ) : (
                                <a
                                    className="motor-name"
                                    href={j.motor.product_url ?? "#"}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {j.count}× {j.motor.name}
                                </a>
                            )}
                        </span>
                        <span className="motor-role">{j.role}</span>
                        {j.motor && (
                            <span className="motor-torque">
                                {torque(j.motor.rated_torque_nm)}/{torque(j.motor.peak_torque_nm)} N·m
                                {j.motor.gear_ratio ? ` · ${j.motor.gear_ratio}` : ""}
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

// The same list, folded behind its count.
export function RobotLoadout({ robot, onOpen, defaultOpen }: Props) {
    if (robot.joints.length === 0) return <MotorList robot={robot} onOpen={onOpen} />;
    return (
        <Fold className="robot-loadout" title={headline(robot)} defaultOpen={defaultOpen}>
            <MotorList robot={robot} onOpen={onOpen} />
        </Fold>
    );
}
