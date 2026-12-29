import type { TierIcon } from "../../lib/columns";
import { hours, num, price } from "../../lib/format";
import { liftRatio, motorCount, payloadNote, runtimeHours, totalPeakTorque } from "../../lib/robots";
import type { Robot, RobotKind } from "../../types";

export const KINDS: { kind: RobotKind; title: string; one: string; useCase: string }[] = [
    { kind: "humanoid", title: "Humanoids", one: "humanoid robot", useCase: "humanoid_joint" },
    { kind: "robot_arm", title: "Robot arms", one: "robot arm", useCase: "robot_arm" },
    { kind: "quadruped", title: "Quadrupeds", one: "quadruped robot", useCase: "quadruped_leg" },
];

export interface Fact {
    label: string;
    text: string;
    // Says what the figure covers, such as "per arm".
    note?: string | null;
    // Shown as four icons until hovered or tapped; the three figures where the
    // next icon lights up.
    tiers?: { icon: TierIcon; value: number; cuts: [number, number, number] };
}

export const levelOf = (value: number, cuts: readonly number[]) => 1 + cuts.filter((c) => value >= c).length;

// Shown as a range when the product has variants.
function priceLabel(r: Robot): string {
    if (r.price_usd == null) return r.kind === "humanoid" || r.availability === "quote_only" ? "Quote" : "–";
    return r.price_max_usd && r.price_max_usd !== r.price_usd ? `${price(r.price_usd)} to ${price(r.price_max_usd)}` : price(r.price_usd);
}

function runtimeLabel(r: Robot): string {
    if (r.power === "mains") return "Mains";
    const h = runtimeHours(r);
    return h == null ? "–" : hours(h);
}

const tiers = (icon: TierIcon, value: number | null, cuts: [number, number, number]): Fact["tiers"] => (value == null ? undefined : { icon, value, cuts });

// The figures beside the robot's name. Counts and hours stay as numbers: they
// are short, and one more or less matters.
export function headlineFacts(r: Robot): Fact[] {
    const torque = totalPeakTorque(r);
    return [
        { label: "Price", text: priceLabel(r), tiers: tiers("usd", r.price_usd, [3000, 6000, 20000]) },
        { label: "All joints, peak", text: torque == null ? "–" : `${num(torque)} N·m`, tiers: tiers("turn", torque, [100, 300, 1000]) },
        { label: "Weight", text: r.weight_kg == null ? "–" : `${num(r.weight_kg, 1)} kg`, tiers: tiers("mass", r.weight_kg, [10, 30, 60]) },
        { label: "Actuators", text: motorCount(r) > 0 ? num(motorCount(r)) : "–" },
        { label: "Runtime", text: runtimeLabel(r) },
    ];
}

// Height for humanoids, top speed for quadrupeds, reach for arms.
function sizeFacts(r: Robot): Fact[] {
    const reach: Fact = { label: "Reach", text: r.reach_mm == null ? "–" : `${num(r.reach_mm)} mm` };
    if (r.kind === "quadruped") return [{ label: "Top speed", text: r.top_speed_mps == null ? "–" : `${num(r.top_speed_mps, 1)} m/s` }];
    if (r.kind === "robot_arm" || (r.height_m == null && r.reach_mm != null)) return [reach];
    return [{ label: "Height", text: r.height_m == null ? "–" : `${num(r.height_m, 2)} m` }, ...(r.reach_mm == null ? [] : [reach])];
}

export function moreFacts(r: Robot): Fact[] {
    const lift = liftRatio(r);
    const note = payloadNote(r);
    return [
        { label: "Degrees of freedom", text: r.dof == null ? "–" : num(r.dof) },
        { label: "Payload", text: r.payload_kg == null ? "–" : `${num(r.payload_kg, 1)} kg`, note },
        ...sizeFacts(r),
        { label: "Payload ÷ own weight", text: lift == null ? "–" : lift.toFixed(2), note: lift == null ? null : note },
    ];
}
