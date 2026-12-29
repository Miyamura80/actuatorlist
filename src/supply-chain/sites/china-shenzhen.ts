import { head } from "./china-more";
import type { Site } from "./types";

// Headquarters of the companies in companies/china-shenzhen. Pins are the
// city centre. Spread into CHINA_SITES.

const SHENZHEN: [number, number] = [22.54, 114.06];

export const CHINA_SHENZHEN_SITES: Site[] = [
    head("tc-drive", "TC Drive", "Guangdong", SHENZHEN, ["tc-drive-harmocore"]),
    head("picea", "Picea Motion", "Guangdong", SHENZHEN, ["picea-profile"]),
    head("dh-robotics", "DH-Robotics", "Guangdong", SHENZHEN, ["dh-robotics-about"]),
    head("paxini", "PaXini", "Guangdong", SHENZHEN, ["paxini-dexh13"]),
    head("rysen", "Rysen Robotics", "Guangdong", SHENZHEN, ["ces-rysen-2027"]),
    head("limx", "LimX Dynamics", "Guangdong", SHENZHEN, ["limx-oli"]),
];
