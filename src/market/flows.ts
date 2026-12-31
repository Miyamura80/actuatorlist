import { ROBOTS } from "../catalog";
import { type ActuatorType, HUMANOIDS, type Humanoid } from "../humanoids";
import { INSTALLS, unitsIn } from "./charts";
import { FACTS } from "./facts";
import { median } from "./median";
import {
    FACTORY_PRICE,
    type JointPrice,
    RV_NOTE,
    humanoidPrice,
    unpriced,
} from "./prices";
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

// Names short enough for a Sankey label on a phone.
export const JOINT_SHORT: Readonly<Record<JointType, string>> = {
    rv: "RV gear",
    strainWave: "Strain-wave",
    planetary: "Planetary",
    wheel: "Wheel drive",
    screw: "Screw",
    tendon: "Tendon, hydraulic",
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

// Actuators per drive in each humanoid on /humanoids, hands left out: few makers
// publish theirs, and the dollar figure per robot leaves them out too.
const tally = (h: Humanoid) => {
    const mix: Partial<Record<JointType, number>> = {};
    let body = 0;
    let hands = 0;
    for (const j of h.joints) {
        if (j.canonical.endsWith("-hand")) {
            hands += j.count;
            continue;
        }
        body += j.count;
        const drive = JOINT_OF[j.actuatorType];
        mix[drive] = (mix[drive] ?? 0) + j.count;
    }
    return { mix, body, hands };
};

// A partial tally would pass for a robot with few actuators, so only robots
// whose main body is mapped in full count.
const BODIES = HUMANOIDS.filter((h) => h.bodyGap === null).map(tally);
const PARTIAL = HUMANOIDS.flatMap((h) =>
    h.bodyGap === null ? [] : [{ id: h.id, name: h.name, why: h.bodyGap }],
);
const COUNTS = BODIES.map((b) => b.body);

// Actuators in the median humanoid, hands left out.
export const HUMANOID_JOINTS = median(COUNTS);

// The spread of today's designs, and what hands add where a maker says.
const handsOf = (basis: Humanoid["handCount"]) =>
    HUMANOIDS.filter((h) => h.handCount === basis).map((h) => tally(h).hands);
const listed = handsOf("published");
const assumed = handsOf("assumed");
export const HUMANOID_DESIGNS = {
    robots: BODIES.length,
    leftOut: PARTIAL,
    basisNote: `${BODIES.length} of the ${HUMANOIDS.length} robots on /humanoids; the other ${PARTIAL.length} have main-body joints we could not map.`,
    low: Math.min(...COUNTS),
    high: Math.max(...COUNTS),
    withHands: listed.length,
    handsNote: `Hands and drive wheels are left out. Only ${listed.length} of the ${HUMANOIDS.length} have a published hand actuator count, at ${Math.min(...listed)} to ${Math.max(...listed)} a robot. For ${assumed.length} more we assume one per axis or gripper, up to ${Math.max(...assumed)}.`,
} as const;

// Joint mix of the average humanoid body: every model counts once, because
// shipments per model are not published.
export const HUMANOID_MIX: Readonly<Partial<Record<JointType, number>>> = (() => {
    const mix: Partial<Record<JointType, number>> = {};
    for (const b of BODIES)
        for (const [type, n] of Object.entries(b.mix)) {
            const j = type as JointType;
            mix[j] = (mix[j] ?? 0) + n / b.body / BODIES.length;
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
    price: JointPrice;
}

export interface FlowView {
    id: string;
    year: number;
    // A forecast, not a year that has happened.
    projected: boolean;
    // Who counted or forecast the humanoids.
    publisher: string;
    title: string;
    inputs: readonly RobotInput[];
}

export interface ArmForecast {
    publisher: string;
    year: number;
    units: number;
    sources: readonly MarketSourceId[];
}

// Forecasts of all factory robots, cobots included, lowest first.
const ARMS_LATER = {
    abi: {
        publisher: "ABI Research",
        year: 2030,
        units: FACTS.armsAbi2030.value,
        sources: FACTS.armsAbi2030.sources,
    },
    interact: {
        publisher: "Interact Analysis",
        year: 2030,
        units: FACTS.armsInteract2030.value,
        sources: FACTS.armsInteract2030.sources,
    },
    ifr: {
        publisher: "IFR",
        year: 2029,
        units: INSTALLS.later,
        sources: ["ifr-industrial-2026"],
    },
} as const satisfies Record<string, ArmForecast>;
export const ARM_FORECASTS: readonly ArmForecast[] = Object.values(ARMS_LATER).sort(
    (a, b) => a.units - b.units,
);

function factory(
    installs: number,
    cobots: number,
    year: string,
    counted: readonly MarketSourceId[] = ["ifr-industrial-2026"],
): RobotInput[] {
    const rv = FACTS.armGearedJoints.value;
    return [
        {
            robot: "arm",
            units: installs - cobots,
            joints: { rv, strainWave: 6 - rv },
            unitsNote: `${year} industrial robots less cobots.`,
            jointsNote:
                "Six axes: three RV, three strain-wave. SCARA and delta robots have fewer, so this leans high.",
            sources: [...counted, "insidedeeptech-ifr", "evst-arm-anatomy"],
            price: { ...FACTORY_PRICE, note: `${FACTORY_PRICE.note} ${RV_NOTE}` },
        },
        {
            robot: "cobot",
            units: cobots,
            joints: { strainWave: FACTS.cobotJoints.value },
            unitsNote:
                year === "2025"
                    ? "IFR count for 2025."
                    : `IFR's 2025 count, growing ${(FACTS.cobotGrowth.value * 100).toFixed(1)}% a year (Interact Analysis). GGII expects over ${FACTS.cobotsChina2030.value.toLocaleString("en-US")} in China alone, so this may lean low.`,
            jointsNote: "Six strain-wave joints.",
            sources: [
                "insidedeeptech-ifr",
                ...(year === "2025"
                    ? []
                    : (["interact-cobots-2026", "ggii-cobots-2025"] as const)),
                "evst-arm-anatomy",
            ],
            price: FACTORY_PRICE,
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
        jointsNote: `Median of ${HUMANOID_DESIGNS.basisNote} Each model's joint mix is weighted equally. ${HUMANOID_DESIGNS.handsNote}`,
        sources: [...sources, "own-humanoids"],
        price: humanoidPrice(HUMANOID_JOINTS),
    };
}

const COBOTS_2030 = Math.round(
    FACTS.cobots2025.value * (1 + FACTS.cobotGrowth.value) ** 5,
);

const quadruped = (
    units: number,
    sources: readonly MarketSourceId[],
    unitsNote: string,
): RobotInput => ({
    robot: "quadruped",
    units,
    joints: { planetary: QUADRUPED_JOINTS },
    unitsNote,
    jointsNote:
        "Median joint count of the quadrupeds on /robots, whose figures come from search summaries. Low-ratio drives assumed for all.",
    sources: [...sources, "own-robots"],
    price: unpriced(
        "twelve joints at catalog list prices would cost more than a whole Unitree Go2.",
    ),
});

// Every robot type but humanoids, at its 2025 count.
const OTHERS_2025: readonly RobotInput[] = [
    ...factory(INSTALLS.now, FACTS.cobots2025.value, "2025"),
    {
        robot: "mobile",
        units: FACTS.mobile2025.value,
        joints: { wheel: FACTS.mobileDrives.value },
        unitsNote: "IFR sample of transport and logistics robots, so it leans low.",
        jointsNote: "Two driven wheels each.",
        sources: ["ifr-service-2026", "hkt-differential-drive"],
        price: unpriced("no wheel drive in our catalog has a price."),
    },
    quadruped(
        FACTS.quadrupeds2025.value,
        FACTS.quadrupeds2025.sources,
        "Counterpoint; IDC counts about 58,000.",
    ),
];

const TODAY: FlowView = {
    id: "2025",
    year: 2025,
    projected: false,
    publisher: "Omdia",
    title: "Robot joints shipped in 2025",
    inputs: [
        ...OTHERS_2025,
        humanoid(
            unitsIn("omdia", 2025),
            ["telecoms-omdia-2025", ...FACTS.humanoidsFullSize2025.sources],
            "Omdia; IFR counts almost 6,900 full-size ones.",
        ),
    ],
};

const forecast = (id: string, publisher: string, source: MarketSourceId): FlowView => ({
    id: `2030-${id}`,
    year: 2030,
    projected: true,
    publisher,
    title: `Robot joints shipped around 2030, ${publisher} forecast`,
    inputs: [
        ...factory(INSTALLS.later, COBOTS_2030, "2029"),
        quadruped(
            FACTS.quadrupeds2030.value,
            FACTS.quadrupeds2030.sources,
            "Smart Analytics Global forecast for 2030, the same in every view.",
        ),
        humanoid(unitsIn(id, 2030), [source], `${publisher} forecast for 2030.`),
    ],
});

const middleOf = <T>(sorted: readonly T[]): T =>
    sorted[Math.floor((sorted.length - 1) / 2)] as T;

// 2025, then each publisher's 2030 forecast of humanoids, lowest first.
export const FLOW_VIEWS: readonly FlowView[] = [
    TODAY,
    forecast("yole", "Yole Group", "yole-humanoid-2025"),
    forecast("sag", "Smart Analytics Global", "sag-humanoid-2026"),
    forecast("idc", "IDC", "embodiedwire-forecasts"),
    forecast("goldman", "Goldman Sachs", "goldman-humanoid-2026"),
    forecast("bofa", "Bank of America", "bofa-physical-ai"),
];

// 2030 at the middle forecast of the arms and of the humanoids.
export const MIDDLE_VIEW: FlowView = (() => {
    const humanoids = middleOf(FLOW_VIEWS.slice(1));
    const arms = middleOf(ARM_FORECASTS);
    return {
        ...humanoids,
        id: "2030-middle",
        publisher: "middle forecasts",
        title: "Robot joints shipped around 2030, middle forecasts",
        inputs: [
            ...factory(arms.units, COBOTS_2030, String(arms.year), arms.sources),
            ...humanoids.inputs.filter((i) => i.robot !== "arm" && i.robot !== "cobot"),
        ],
    };
})();

// A year in which `humanoids` ship and every other robot stays at 2025.
export const scenario = (humanoids: number): FlowView => ({
    id: "scenario",
    year: 2025,
    projected: false,
    publisher: "",
    title: "Robot joints in one year",
    inputs: [...OTHERS_2025, humanoid(humanoids, [], "The number you set.")],
});

export interface JointFlow {
    joint: JointType;
    robot: RobotType;
    joints: number;
    // Null when the robot is not priced.
    usd: number | null;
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
        wholeJoints(i).map(([joint, joints]) => ({
            joint,
            robot: i.robot,
            joints,
            usd: i.price.usd === null ? null : joints * i.price.usd,
        })),
    );
}

export const jointTotal = (view: FlowView, robot?: RobotType): number =>
    jointFlows(view)
        .filter((f) => !robot || f.robot === robot)
        .reduce((s, f) => s + f.joints, 0);

// Dollars of the priced robots; null when none of the ones asked for has a price.
export function dollarTotal(view: FlowView, robot?: RobotType): number | null {
    const priced = jointFlows(view).flatMap((f) =>
        f.usd !== null && (!robot || f.robot === robot) ? [f.usd] : [],
    );
    return priced.length ? priced.reduce((s, v) => s + v, 0) : null;
}

export const jointsPerRobot = (i: RobotInput): number =>
    Object.values(i.joints).reduce((s, n) => s + n, 0);

// Robot types counted in 2025 that this view has no forecast for.
export const missingRobots = (view: FlowView): RobotType[] =>
    TODAY.inputs
        .map((i) => i.robot)
        .filter((r) => !view.inputs.some((i) => i.robot === r));

export const unpricedRobots = (view: FlowView): RobotType[] =>
    view.inputs.flatMap((i) => (i.price.usd === null ? [i.robot] : []));

// What the estimate leaves out, and why.
export const FLOW_GAPS: readonly string[] = [
    "Mobile robots in 2030: we found no unit forecast on a page we could open.",
    "Surgical robots, exoskeletons and drones: no actuator count per unit with a source.",
    "Humanoid hands, grippers and consumer robots such as vacuums.",
];
