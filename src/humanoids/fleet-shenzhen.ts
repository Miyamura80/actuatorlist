import { type JointSpec, robot } from "./build";
import type { Humanoid } from "./types";

// LimX Oli, Leju Kuavo 4 Pro and AI² Robotics AlphaBot 2. All three makers
// publish joint torques; none states its reducer design.

const OLI_SRC = ["oli-model"];
const OLI_TYPE =
    "LimX publishes the gear ratios (25, 28.17 and 36:1) but not the reducer design; ratios in this band are typically multi-stage planetary";
const OLI_LIMIT = "torque limit in LimX's published joint table";

const oliJoint = (
    at: JointSpec["at"],
    torque: number,
    ratio: number,
    extra: Partial<JointSpec> = {},
): JointSpec => ({
    at,
    type: "planetary",
    inferredFrom: OLI_TYPE,
    reducer: `${ratio}:1`,
    torque,
    figureNote: OLI_LIMIT,
    src: OLI_SRC,
    ...extra,
});

const oli = robot({
    id: "limx-oli",
    bodyGap: null,
    name: "Oli",
    brand: "LimX Dynamics",
    country: "CN",
    dof: 31,
    height_m: 1.65,
    weight_kg: 52.5,
    price_usd: null,
    price_max_usd: null,
    product_url: "https://www.limxdynamics.com/en/products/oli",
    summary:
        "Full-size research humanoid with openly licensed models that list torque and gear ratio for all 31 joints. Push-rod linkages drive the ankles and the waist roll and pitch. Weight is the base model's mass.",
    notCounted: "The optional gripper and dexterous hand.",
    sources: [...OLI_SRC, "oli-site"],
    joints: [
        oliJoint(["hip-pitch", "hip-roll", "hip-yaw", "knee"], 140, 25),
        oliJoint(["ankle-pitch", "ankle-roll"], 42, 36, {
            figureNote: `${OLI_LIMIT}; two motors share each ankle through push rods`,
        }),
        oliJoint(["waist"], 42, 36, {
            count: 3,
            figureNote: `${OLI_LIMIT}, for each of yaw, roll and pitch`,
        }),
        oliJoint(["shoulder-pitch", "shoulder-roll", "shoulder-yaw", "elbow"], 42, 25),
        oliJoint(["wrist"], 19, 28.17, { count: 3 }),
        oliJoint(["neck"], 19, 28.17, { count: 2 }),
    ],
});

const KUAVO_SRC = ["kuavo-config", "kuavo-urdf"];
const KUAVO_TYPE = "Leju's config names the motor model but not its reducer design";

const kuavoJoint = (
    at: JointSpec["at"],
    motor: string,
    torque: number,
    figureNote = "peak torque limit in Leju's v4.2 hardware config",
    count = 1,
): JointSpec => ({
    at,
    count,
    type: "other",
    inferredFrom: KUAVO_TYPE,
    motor,
    torque,
    figureNote,
    src: KUAVO_SRC,
});
const kuavoLeg = (urdf: number) =>
    `peak torque limit in Leju's v4.2 hardware config; the v4.2 URDF allows ${urdf} N·m`;

const kuavo = robot({
    id: "leju-kuavo-4-pro",
    bodyGap: null,
    name: "Kuavo 4 Pro",
    brand: "Leju Robotics",
    country: "CN",
    dof: 28,
    height_m: 1.66,
    weight_kg: 55,
    price_usd: null,
    price_max_usd: null,
    product_url: "https://www.lejurobot.com/en/products/kuavo-my",
    summary:
        "Full-size humanoid whose open control code lists the motor model and torque limit of each joint. The 28 joints are 12 in the legs, 14 in the arms and 2 in the head; it is also sold in other joint counts, with or without hands.",
    notCounted: "The optional dexterous hands or grippers.",
    sources: [...KUAVO_SRC, "kuavo-readme", "kuavo-starx"],
    joints: [
        kuavoJoint(["hip-roll"], "PA100_20", 127, kuavoLeg(180)),
        kuavoJoint(["hip-yaw"], "PA100_10", 22.2, kuavoLeg(100)),
        kuavoJoint(["hip-pitch"], "PA100_10", 72, kuavoLeg(100)),
        kuavoJoint(["knee"], "PA100_20", 135, kuavoLeg(180)),
        kuavoJoint(["ankle-pitch", "ankle-roll"], "CK", 27, kuavoLeg(36)),
        kuavoJoint(["shoulder-pitch"], "PA100_10", 66.67),
        kuavoJoint(["shoulder-roll", "elbow"], "RuiWo PA72", 75),
        kuavoJoint(["shoulder-yaw"], "RuiWo PA60", 57),
        kuavoJoint(["wrist"], "RuiWo PA43", 14.1, undefined, 3),
        kuavoJoint(
            ["neck"],
            "RuiWo PA43",
            12,
            "URDF limit for head pitch; head yaw is limited to 1.5 N·m",
            2,
        ),
    ],
});

const ALPHABOT_SRC = ["alphabot2-hardware"];
const ALPHABOT_TYPE =
    "the hardware guide gives gear ratios and torques for these joints but not the reducer design";
const ALPHABOT_ARM =
    "the hardware guide gives a 7-DOF arm with a 4 kg payload but no joint motors";

const alphabot = robot({
    id: "ai2-alphabot-2",
    bodyGap: null,
    name: "AlphaBot 2",
    brand: "AI² Robotics",
    country: "CN",
    dof: 22,
    height_m: 1.8,
    weight_kg: 135,
    price_usd: null,
    price_max_usd: null,
    product_url: "https://ai2robotics.com/en/",
    summary:
        "Two-armed humanoid on a two-wheel-drive base. One folding column with an ankle, a knee and a waist joint raises and lowers the body; its knee and ankle motors peak at 436 N·m.",
    notCounted: "The two drive wheels and the hands or grippers, which vary by order.",
    sources: ALPHABOT_SRC,
    joints: [
        {
            at: ["waist"],
            count: 2,
            type: "other",
            inferredFrom: ALPHABOT_TYPE,
            reducer: "121:1",
            torque: 436,
            figureNote:
                "knee and ankle of the single folding column, shown at the waist because there is no left and right leg; 169 N·m rated at 2,000 rpm",
            src: ALPHABOT_SRC,
        },
        {
            at: ["waist"],
            type: "other",
            inferredFrom: ALPHABOT_TYPE,
            reducer: "121:1",
            torque: 207,
            figureNote: "waist pitch; 84 N·m rated at 2,000 rpm",
            src: ALPHABOT_SRC,
        },
        {
            at: ["waist"],
            type: "other",
            inferredFrom: ALPHABOT_TYPE,
            reducer: "101:1",
            torque: 66,
            figureNote: "waist yaw; 30 N·m rated at 2,000 rpm",
            src: ALPHABOT_SRC,
        },
        {
            at: ["neck"],
            count: 2,
            type: "other",
            inferredFrom: ALPHABOT_TYPE,
            reducer: "51:1",
            torque: 3.3,
            figureNote: "pitch and yaw, each; 1.8 N·m rated at 2,000 rpm",
            src: ALPHABOT_SRC,
        },
        {
            at: ["shoulder-pitch", "shoulder-roll", "shoulder-yaw", "elbow"],
            type: "other",
            inferredFrom: ALPHABOT_ARM,
            size: "m",
            sizeFrom: "4 kg payload at 723 mm reach (class estimated)",
            src: ALPHABOT_SRC,
        },
        {
            at: ["wrist"],
            count: 3,
            type: "other",
            inferredFrom: ALPHABOT_ARM,
            size: "s",
            sizeFrom: "wrist (class estimated)",
            src: ALPHABOT_SRC,
        },
    ],
});

export const SHENZHEN_FLEET: Humanoid[] = [oli, kuavo, alphabot];
