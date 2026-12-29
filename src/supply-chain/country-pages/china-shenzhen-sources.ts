import type { ChinaSource } from "./china-more-sources";

// Sources for the Shenzhen maker batch (companies/china-shenzhen). Every page
// was opened on the day the batch was built, so each carries that date in
// `accessed`. Spread into CHINA_SOURCES (./china-sources).

const ACCESSED = "2026-12-29";

const src = (
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: ChinaSource["kind"] = "company-site",
): ChinaSource => ({
    id,
    publisher,
    title,
    url,
    kind,
    reuse: "facts",
    accessed: ACCESSED,
});

export const CHINA_SHENZHEN_SOURCES: ChinaSource[] = [
    src(
        "tc-drive-harmocore",
        "TC Drive",
        "Lightweight Harmonic Actuator datasheet, Rev.2610a",
        "https://www.tc-drive.com/uploadfile/file/20261007/1791373955862362.pdf",
    ),
    src(
        "picea-profile",
        "Picea Motion",
        "Company Profile",
        "https://www.piceamotiondrive.com/hans-motion-company-profile/",
    ),
    src(
        "dh-robotics-about",
        "DH-Robotics",
        "About DH-Robotics",
        "https://en.dh-robotics.com/about",
    ),
    src(
        "dh-robotics-dh-5-6",
        "DH-Robotics",
        "DH-5-6 Dexterous Hand",
        "https://en.dh-robotics.com/product/dh-5-6",
    ),
    src(
        "paxini-dexh13",
        "PaXini",
        "DexH13 GEN2 dexterous hand",
        "https://paxini.com/dex/gen2",
    ),
    src("rysen-apex-hand", "Rysen Robotics", "Apex Hand", "https://www.rysenbot.com/"),
    src(
        "ces-rysen-2027",
        "CES 2027",
        "Exhibitor: Rysen Robotics (Shenzhen) Co., Ltd.",
        "https://exhibitors.ces.tech/8_0/exhibitor/exhibitor-details.cfm?exhid=001Pp00002Jsap0IAB",
        "reference",
    ),
    src(
        "limx-oli",
        "LimX Dynamics",
        "LimX Oli full-size humanoid",
        "https://www.limxdynamics.com/en/products/oli",
    ),
];
