import type { Company } from "./types";

// Shenzhen makers of reducers, joint modules, dexterous hands and humanoids,
// each checked against the company's own site or its trade show listing.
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
        url: "https://paxini.com/dex/gen2",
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
];
