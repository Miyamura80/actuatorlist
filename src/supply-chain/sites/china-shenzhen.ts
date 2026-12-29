import { head } from "./china-more";
import type { Site } from "./types";

// Headquarters of the companies in companies/china-shenzhen. Pins are the
// city centre. Spread into CHINA_SITES.

const SHENZHEN: [number, number] = [22.54, 114.06];

export const CHINA_SHENZHEN_SITES: Site[] = [
    head("tc-drive", "TC Drive", "Guangdong", SHENZHEN, ["tc-drive-harmocore"]),
    head("picea", "Picea Motion", "Guangdong", SHENZHEN, ["picea-profile"]),
    head("dh-robotics", "DH-Robotics", "Guangdong", SHENZHEN, ["dh-robotics-about"]),
    head("paxini", "PaXini", "Guangdong", SHENZHEN, ["embodiedterms-paxini"]),
    head("rysen", "Rysen Robotics", "Guangdong", SHENZHEN, ["ces-rysen-2027"]),
    head("limx", "LimX Dynamics", "Guangdong", SHENZHEN, ["limx-faq"]),
    head("astribot", "Astribot", "Guangdong", SHENZHEN, ["chinadaily-astribot"]),
    head("x-square", "X Square Robot", "Guangdong", SHENZHEN, ["wikipedia-x-square"]),
    head("ai2-robotics", "AI² Robotics", "Guangdong", SHENZHEN, ["robotreport-ai2"]),
    head("kinetix-ai", "Kinetix AI", "Guangdong", SHENZHEN, ["biped-kinetix"]),
    head("shuzi-huaxia", "Shuzi Huaxia", "Guangdong", SHENZHEN, [
        "shuzi-huaxia-contact",
    ]),
    head("ufactory", "UFactory", "Guangdong", SHENZHEN, ["ufactory-contact"]),
    head("elephant-robotics", "Elephant Robotics", "Guangdong", SHENZHEN, [
        "elephant-intro",
    ]),
];
