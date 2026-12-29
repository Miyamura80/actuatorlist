import type { Company } from "./types";

// Shenzhen makers of reducers, joint modules, dexterous hands, robot arms and
// humanoids, each checked against the company's own site or its trade show listing.
// Ownership is left out where no source read for this batch states it.
// Spread into CHINA_COMPANIES (./china).

type Seg = Company["segment"];

const cn = (
    id: string,
    name: string,
    localName: string | null,
    segment: Seg,
    rest: Omit<Company, "id" | "name" | "localName" | "segment" | "hqCountry">,
): Company => ({
    id,
    name,
    ...(localName ? { localName } : {}),
    segment,
    hqCountry: "CN",
    ...rest,
});

const GEAR: Seg = "gears-screws-bearings";
const OEM: Seg = "robot-actuator-oem";

export const CHINA_SHENZHEN_COMPANIES: Company[] = [
    cn("tc-drive", "TC Drive", "同川科技", GEAR, {
        stages: ["gearing", "actuator"],
        products: ["Harmonic reducers", "HarmoCore joint actuators"],
        url: "https://www.tc-drive.com/",
        sources: ["tc-drive-harmocore"],
    }),
    cn("picea", "Picea Motion", null, GEAR, {
        stages: ["gearing"],
        products: ["Harmonic reducers"],
        url: "https://www.piceamotiondrive.com/hans-motion-company-profile/",
        sources: ["picea-profile"],
    }),
    cn("dh-robotics", "DH-Robotics", "大寰机器人", OEM, {
        stages: ["actuator"],
        products: [
            "Electric grippers",
            "Dexterous hands",
            "Linear coil actuators",
            "Servo electric cylinders",
        ],
        url: "https://en.dh-robotics.com/about",
        sources: ["dh-robotics-about", "dh-robotics-dh-5-6"],
    }),
    cn("paxini", "PaXini", "帕西尼", OEM, {
        stages: ["actuator", "robot"],
        products: ["DexH13 dexterous hand", "Tactile sensors", "TORA-ONE humanoid"],
        url: "https://paxini.com/en/dex/gen2",
        sources: ["paxini-dexh13"],
    }),
    cn("rysen", "Rysen Robotics", "源升智能", OEM, {
        stages: ["actuator"],
        products: ["Apex Hand (16 active DOF)"],
        url: "https://www.rysenbot.com/",
        sources: ["rysen-apex-hand", "ces-rysen-2027"],
    }),
    cn("limx", "LimX Dynamics", "逐际动力", OEM, {
        stages: ["robot"],
        products: ["Oli humanoid (31 DOF)"],
        url: "https://www.limxdynamics.com/en/products/oli",
        sources: ["limx-oli"],
    }),
    cn("astribot", "Astribot", "星尘智能", OEM, {
        stages: ["robot"],
        products: ["S1 and T1 robots"],
        url: "https://www.astribot.com/en/",
        sources: ["astribot-home", "chinadaily-astribot"],
    }),
    cn("x-square", "X Square Robot", "自变量机器人", OEM, {
        stages: ["actuator", "robot"],
        products: ["Quanta X1 and X2 wheeled robots", "ArtiXon dexterous hand"],
        url: "https://x2robot.com/en/about",
        sources: ["x-square-about"],
    }),
    cn("ai2-robotics", "AI² Robotics", "智平方", OEM, {
        stages: ["robot"],
        products: ["AlphaBot 2 wheeled humanoid"],
        url: "https://ai2robotics.com/en/",
        sources: ["ai2-alphabot2-joints", "robotreport-ai2"],
    }),
    cn("kinetix-ai", "Kinetix AI", "超维动力", OEM, {
        stages: ["actuator", "robot"],
        products: ["KAI Hand (20 active DOF)", "KaiBot humanoid"],
        url: "https://www.kinetixai.tech/en/about",
        sources: ["kinetix-about", "kinetix-kaihand"],
    }),
    cn("shuzi-huaxia", "Shuzi Huaxia", "数字华夏", OEM, {
        stages: ["robot"],
        products: ["Xialan R03 and Xiaqi X02 service humanoids"],
        url: "https://www.digit.com.cn/",
        sources: ["shuzi-huaxia-home"],
    }),
    cn("ufactory", "UFactory", null, OEM, {
        stages: ["robot"],
        products: ["xArm, Lite 6 and 850 robot arms"],
        url: "https://www.ufactory.cc/",
        sources: ["ufactory-joints"],
    }),
    cn("elephant-robotics", "Elephant Robotics", "大象机器人", OEM, {
        stages: ["actuator", "robot"],
        products: ["MC and MS strain-wave joint modules", "myCobot robot arms"],
        url: "https://www.elephantrobotics.com/robotic-module/",
        sources: ["elephant-modules"],
    }),
];
