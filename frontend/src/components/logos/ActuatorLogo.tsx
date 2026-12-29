import { makerOf, resolveBrand } from "../../../../src/brands";
import { ACTUATORS, getActuator } from "../../../../src/catalog";
import { CompanyLogo } from "../CompanyLogo";

// The maker's logo beside a catalog actuator's name. `label` is the text
// printed next to it (default: the catalog name): when that already names the
// maker the logo is decorative, otherwise it carries the maker's name.
export function ActuatorLogo({ id, label, size = 16 }: { id: string; label?: string; size?: number }) {
    const a = getActuator(id);
    if (!a) return null;
    const maker = makerOf(a.brand);
    const named = (label ?? a.name).toLowerCase().includes(maker.toLowerCase());
    return <CompanyLogo name={maker} size={size} standalone={!named} />;
}

// The same for a robot's motor, which is only a printed label ("RobStride 04",
// "EC-A4310-P2-36"). Nothing when the maker is unknown, or is the robot's own
// brand, whose logo the robot's heading already carries.
export function MotorLogo({ motor, robotBrand }: { motor: string; robotBrand: string }) {
    const part = ACTUATORS.find((a) => a.name.includes(motor));
    const maker = part ? makerOf(part.brand) : resolveBrand(motor.split(" ")[0] ?? "")?.name;
    if (!maker || maker === makerOf(robotBrand)) return null;
    return <CompanyLogo name={maker} standalone={!motor.toLowerCase().includes(maker.toLowerCase())} />;
}
