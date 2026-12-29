import { ROBOTS } from "../catalog";
import { type ActuatorType, HUMANOIDS, humanoidTotals } from "../humanoids";
import { INSTALLS, unitsIn } from "./charts";
import { FACTS } from "./facts";
import type { MarketSourceId } from "./sources";

// Our estimate of how many actuated joints go into each kind of robot:
// robots shipped (cited) times actuators per robot. No publisher splits this.

const JOINT_TYPES = {
    rv: "RV and cycloidal gear",
    strainWave: "Strain-wave gear",
    planetary: "Planetary and quasi direct drive",
    wheel: "Geared wheel drive",
    screw: "Roller and ball screw",
    tendon: "Tendon and hydraulic",
    undisclosed: "Type undisclosed",
} as const;
export type JointType = keyof typeof JOINT_TYPES;

// Names short enough for a treemap tile.
export const JOINT_SHORT: Readonly<Record<JointType, string>> = {
    rv: "RV gear",
    strainWave: "Strain-wave",
    planetary: "Planetary",
    wheel: "Wheel drive",
    screw: "Screw",
    tendon: "Tendon",
    undisclosed: "Undisclosed",
};

const ROBOT_TYPES = {
    arm: "Industrial arms",
    cobot: "Cobots",
    mobile: "Mobile robots",
    quadruped: "Quadrupeds",
    humanoid: "Humanoids",
} as const;
export type RobotType = keyof typeof ROBOT_TYPES;

export const jointLabel = (t: JointType): string => JOINT_TYPES[t];
export const robotLabel = (t: RobotType): string => ROBOT_TYPES[t];

const JOINT_OF: Record<ActuatorType, JointType> = {
    qdd: "planetary",
    planetary: "planetary",
    harmonic: "strainWave",
    cycloidal: "rv",
    "linear-roller-screw": "screw",
    "linear-ball-screw": "screw",
    hydraulic: "tendon",
    tendon: "tendon",
    other: "undisclosed",
};

const median = (values: number[]): number => {
    const v = [...values].sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2
        ? (v[m] as number)
        : ((v[m - 1] as number) + (v[m] as number)) / 2;
};

const TOTALS = HUMANOIDS.map(humanoidTotals);

// Actuators in the median humanoid on /humanoids.
export const HUMANOID_JOINTS = median(TOTALS.map((t) => t.actuators));

// Joint mix of the average humanoid model: every model counts once, because
// shipments per model are not published.
export const HUMANOID_MIX: Readonly<Partial<Record<JointType, number>>> = (() => {
    const mix: Partial<Record<JointType, number>> = {};
    for (const t of TOTALS)
        for (const [type, n] of Object.entries(t.actuatorCountByType)) {
            const j = JOINT_OF[type as ActuatorType];
            mix[j] = (mix[j] ?? 0) + n / t.actuators / TOTALS.length;
        }
    return mix;
})();

export const QUADRUPED_JOINTS = median(
    ROBOTS.flatMap((r) => (r.kind === "quadruped" && r.dof ? [r.dof] : [])),
);

export interface RobotInput {
    robot: RobotType;
    units: number;
    // Joints per robot by type.
    joints: Readonly<Partial<Record<JointType, number>>>;
    // Where units and joints come from, in one sentence each.
    unitsNote: string;
    jointsNote: string;
    sources: readonly MarketSourceId[];
}

export interface FlowView {
    id: "today" | "2030-low" | "2030-high";
    label: string;
    title: string;
    inputs: readonly RobotInput[];
}

const COBOT_SHARE = FACTS.cobots2025.value / INSTALLS.now;

function factory(installs: number, cobots: number, year: string): RobotInput[] {
    const rv = FACTS.armGearedJoints.value;
    return [
        {
            robot: "arm",
            units: installs - cobots,
            joints: { rv, strainWave: 6 - rv },
            unitsNote: `${year} industrial robots less cobots.`,
            jointsNote:
                "Six axes: three RV, three strain-wave. SCARA and delta robots have fewer, so this leans high.",
            sources: ["ifr-industrial-2026", "insidedeeptech-ifr", "evst-arm-anatomy"],
        },
        {
            robot: "cobot",
            units: cobots,
            joints: { strainWave: FACTS.cobotJoints.value },
            unitsNote:
                year === "2025"
                    ? "IFR count for 2025."
                    : "2025's cobot share of industrial robots, held constant.",
            jointsNote: "Six strain-wave joints.",
            sources: [
                ...(year === "2025" ? [] : (["ifr-industrial-2026"] as const)),
                "insidedeeptech-ifr",
                "evst-arm-anatomy",
            ],
        },
    ];
}

function humanoid(
    units: number,
    sources: readonly MarketSourceId[],
    unitsNote: string,
): RobotInput {
    return {
        robot: "humanoid",
        units,
        joints: Object.fromEntries(
            Object.entries(HUMANOID_MIX).map(([j, share]) => [
                j,
                share * HUMANOID_JOINTS,
            ]),
        ),
        unitsNote,
        jointsNote: `Median of the ${HUMANOIDS.length} robots on /humanoids, with each model's joint mix weighted equally. Hands count only where that map has their joints.`,
        sources: [...sources, "own-humanoids"],
    };
}

const later = Math.round(INSTALLS.later * COBOT_SHARE);

export const FLOW_VIEWS: readonly FlowView[] = [
    {
        id: "today",
        label: "2025",
        title: "Robot joints shipped in 2025",
        inputs: [
            ...factory(INSTALLS.now, FACTS.cobots2025.value, "2025"),
            {
                robot: "mobile",
                units: FACTS.mobile2025.value,
                joints: { wheel: FACTS.mobileDrives.value },
                unitsNote:
                    "IFR sample of transport and logistics robots, so it leans low.",
                jointsNote: "Two driven wheels each.",
                sources: ["ifr-service-2026", "hkt-differential-drive"],
            },
            {
                robot: "quadruped",
                units: FACTS.quadrupeds2025.value,
                joints: { planetary: QUADRUPED_JOINTS },
                unitsNote: "Counterpoint; IDC counts about 58,000.",
                jointsNote:
                    "Median joint count of the quadrupeds on /robots, whose figures come from search summaries. Low-ratio drives assumed for all.",
                sources: ["36kr-quadrupeds", "own-robots"],
            },
            humanoid(
                unitsIn("omdia", 2025),
                ["agibot-omdia-2025", ...FACTS.humanoidsFullSize2025.sources],
                "Omdia; IFR counts almost 6,900 full-size ones.",
            ),
        ],
    },
    {
        id: "2030-low",
        label: "2030, low",
        title: "Robot joints shipped around 2030, low case",
        inputs: [
            ...factory(INSTALLS.later, later, "2029"),
            humanoid(
                unitsIn("sag", 2030),
                ["sag-humanoid-2026"],
                "Smart Analytics Global forecast for 2030.",
            ),
        ],
    },
    {
        id: "2030-high",
        label: "2030, high",
        title: "Robot joints shipped around 2030, high case",
        inputs: [
            ...factory(INSTALLS.later, later, "2029"),
            humanoid(
                unitsIn("bofa", 2030),
                ["bofa-physical-ai"],
                "Bank of America forecast for 2030.",
            ),
        ],
    },
];

export interface JointFlow {
    joint: JointType;
    robot: RobotType;
    joints: number;
}

// Whole joints per drive that add up to the robot's own total: round down,
// then hand the remainder to the largest fractions.
function wholeJoints(i: RobotInput): [JointType, number][] {
    const exact = (Object.entries(i.joints) as [JointType, number][]).map(
        ([joint, n]) => ({ joint, n: n * i.units, whole: Math.floor(n * i.units) }),
    );
    const total = Math.round(exact.reduce((s, e) => s + e.n, 0));
    const spare = total - exact.reduce((s, e) => s + e.whole, 0);
    const first = [...exact]
        .sort((a, b) => b.n - b.whole - (a.n - a.whole))
        .slice(0, spare);
    return exact.map((e) => [e.joint, e.whole + (first.includes(e) ? 1 : 0)]);
}

export function jointFlows(view: FlowView): JointFlow[] {
    return view.inputs.flatMap((i) =>
        wholeJoints(i).map(([joint, joints]) => ({ joint, robot: i.robot, joints })),
    );
}

export const jointTotal = (view: FlowView, robot?: RobotType): number =>
    jointFlows(view)
        .filter((f) => !robot || f.robot === robot)
        .reduce((s, f) => s + f.joints, 0);

export const jointsPerRobot = (i: RobotInput): number =>
    Object.values(i.joints).reduce((s, n) => s + n, 0);

// Robot types counted in 2025 that this view has no forecast for.
export const missingRobots = (view: FlowView): RobotType[] =>
    (FLOW_VIEWS[0] as FlowView).inputs
        .map((i) => i.robot)
        .filter((r) => !view.inputs.some((i) => i.robot === r));

// What the estimate leaves out, and why.
export const FLOW_GAPS: readonly string[] = [
    "Quadrupeds and mobile robots in 2030: we found no unit forecast on a page we could open.",
    "Surgical robots, exoskeletons and drones: no actuator count per unit with a source.",
    "Grippers, hands that the joint map leaves out, and consumer robots such as vacuums.",
];
