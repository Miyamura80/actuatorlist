// Relative imports (no "@/" alias, no server-only modules): the browser bundle
// draws the same shortlists on /actuators.
import { ACTUATORS, type Actuator } from "../../../catalog";
import { INCOMPLETE_KINDS, partKind } from "../../../catalog/part-kind";
import { shortlist } from "../../../catalog/shortlist";
import { DEFAULT_ARM, jointLoads } from "../../../engineering/arm-torque";
import { HUMANOID_GUIDE_PATH, HUMANOID_USE_CASES, JOINTS } from "../humanoid-joints";

// Cross-brand shortlists by robot type: for one stated static load, the
// lightest complete joint from each brand whose rated torque covers it.

export const QDD_GUIDE_PATH = "/guides/qdd-actuators";
export const ARM_GUIDE_PATH = "/guides/robot-arm-motors";

export const ARM_USE_CASES = [
    "robot_arm",
    "cobot_joint",
    "cobot_arm",
    "cobot",
] as const;

// Quasi direct drive has no standard cut-off; this one keeps the single-stage
// ratios sold for legs and drops the 20:1 and higher gearboxes.
export const QDD_MAX_RATIO = 10;

const G = 9.807;

// A hypothetical 15 kg quadruped at a trot, two feet down: each stance knee
// holds half the robot with the foot 0.10 m from the knee axis.
const LEG = { massKg: 15, stanceLegs: 2, leverM: 0.1 };
export const LEG_KNEE_NM =
    Math.round(((LEG.massKg * G * LEG.leverM) / LEG.stanceLegs) * 10) / 10;
export const LEG_WORKING = `${LEG.massKg} kg × ${G} × ${LEG.leverM.toFixed(2)} m ÷ ${LEG.stanceLegs} legs`;

export function gearRatio(a: Actuator): number | null {
    const ratio = Number.parseFloat(a.gear_ratio ?? "");
    return Number.isFinite(ratio) ? ratio : null;
}

function isLowRatio(a: Actuator): boolean {
    const ratio = gearRatio(a);
    return ratio !== null && ratio <= QDD_MAX_RATIO;
}

interface RobotType {
    id: "quadruped" | "humanoid" | "arm";
    title: string;
    torqueNm: number;
    // The joint the load belongs to, for the card's one-line summary.
    load: string;
    // How the load was worked out.
    basis: string;
    useCases: readonly string[];
    extraRule?: { text: string; passes: (a: Actuator) => boolean };
    more: { label: string; path: string };
}

const humanoidShoulder = JOINTS.find((j) => j.id === "shoulder");
if (!humanoidShoulder) throw new Error("Humanoid guide has no shoulder joint");

export const ROBOT_TYPES: readonly RobotType[] = [
    {
        id: "quadruped",
        title: "Quadruped legs",
        torqueNm: LEG_KNEE_NM,
        load: "knee of a 15 kg robot",
        basis: `Two-leg stance, foot 0.10 m from the knee axis: ${LEG_WORKING}.`,
        useCases: ["quadruped_leg", "legged_robot"],
        extraRule: {
            text: `reduction of ${QDD_MAX_RATIO}:1 or lower`,
            passes: isLowRatio,
        },
        more: { label: "QDD actuator guide", path: QDD_GUIDE_PATH },
    },
    {
        id: "humanoid",
        title: "Humanoid joints",
        torqueNm: humanoidShoulder.torqueNm,
        load: "shoulder of a 50 kg robot",
        basis: `${humanoidShoulder.pose[0]?.toUpperCase()}${humanoidShoulder.pose.slice(1)}.`,
        useCases: HUMANOID_USE_CASES,
        more: { label: "All seven joints", path: HUMANOID_GUIDE_PATH },
    },
    {
        id: "arm",
        title: "Robot arms",
        torqueNm: Math.round((jointLoads(DEFAULT_ARM)[0]?.torqueNm ?? 0) * 10) / 10,
        load: "shoulder of a 2 kg-payload arm",
        basis: "The arm calculator's default 0.87 m arm, held straight out.",
        useCases: ARM_USE_CASES,
        more: { label: "Robot arm motor guide", path: ARM_GUIDE_PATH },
    },
];

export interface RobotShortlist {
    type: RobotType;
    rows: Actuator[];
}

// Every buyable joint whose rated torque covers a load, lightest first.
export function ratedJoints(
    torqueNm: number,
    useCases: readonly string[],
    passes: (a: Actuator) => boolean = () => true,
): Actuator[] {
    const buyable = ACTUATORS.filter(
        (a) =>
            partKind(a) === "joint" &&
            a.availability === "in_production" &&
            a.price_usd !== null &&
            a.weight_g !== null &&
            passes(a),
    );
    return shortlist(buyable, { torqueNm, useCases }, Number.POSITIVE_INFINITY)
        .rows.filter((r) => r.torque === "rated")
        .map((r) => r.actuator);
}

export function lightestByBrand(...args: Parameters<typeof ratedJoints>): Actuator[] {
    // Lightest first, so the first part seen from a brand is its lightest.
    const byBrand = new Map<string, Actuator>();
    for (const actuator of ratedJoints(...args))
        if (!byBrand.has(actuator.brand)) byBrand.set(actuator.brand, actuator);
    return [...byBrand.values()];
}

function robotShortlist(type: RobotType): RobotShortlist {
    return {
        type,
        rows: lightestByBrand(type.torqueNm, type.useCases, type.extraRule?.passes),
    };
}

export const ROBOT_SHORTLISTS: readonly RobotShortlist[] =
    ROBOT_TYPES.map(robotShortlist);

export const SHORTLIST_RULE =
    "The lightest part from each brand whose rated torque covers the load. Complete joints only (motor, gearbox and drive in one), in production, with a public USD price. Loads are static, for a hypothetical robot: walking, impacts and acceleration add to them.";

// Everything that is not a complete joint, grouped by what it lacks.
export const INCOMPLETE_PARTS = INCOMPLETE_KINDS.map((k) => ({
    ...k,
    parts: ACTUATORS.filter((a) => partKind(a) === k.kind).sort((a, b) =>
        a.name.localeCompare(b.name),
    ),
})).filter((k) => k.parts.length > 0);
