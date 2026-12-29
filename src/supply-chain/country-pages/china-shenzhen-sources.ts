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
        "https://paxini.com/en/dex/gen2",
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
    src(
        "limx-faq",
        "LimX Dynamics",
        "Frequently asked questions",
        "https://www.limxdynamics.com/en/faq",
    ),
    src(
        "embodiedterms-paxini",
        "Embodied AI Glossary",
        "PaXini Tech",
        "https://embodiedterms.com/en/t/paxini-tech/",
        "reference",
    ),
    src(
        "astribot-home",
        "Astribot",
        "Astribot home page",
        "https://www.astribot.com/en/",
    ),
    src(
        "chinadaily-astribot",
        "China Daily",
        "Shenzhen's AI robotics company Astribot to scale up business",
        "https://www.chinadaily.com.cn/a/202611/05/WS6aec7a3be4b03ebf8519a98a.html",
        "press",
    ),
    src(
        "x-square-about",
        "X Square Robot",
        "About X Square Robot",
        "https://x2robot.com/en/about",
    ),
    src(
        "wikipedia-x-square",
        "Wikipedia",
        "X Square Robot",
        "https://en.wikipedia.org/wiki/X_Square_Robot",
        "reference",
    ),
    src(
        "ai2-alphabot2-joints",
        "AI² Robotics",
        "AlphaBot 2 hardware architecture",
        "https://docs.ai2robotics.com/alphabot2/hardware/architecture/",
    ),
    src(
        "robotreport-ai2",
        "The Robot Report",
        "AI2 Robotics raises Series B funding to advance AlphaBot, embodied AI",
        "https://www.therobotreport.com/ai2-robotics-raises-series-b-funding-advance-alphabot-embodied-ai/",
        "press",
    ),
    src(
        "kinetix-about",
        "Kinetix AI",
        "About Kinetix AI",
        "https://www.kinetixai.tech/en/about",
    ),
    src(
        "kinetix-kaihand",
        "Kinetix AI",
        "KAI Hand",
        "https://www.kinetixai.tech/en/kaihand",
    ),
    src(
        "biped-kinetix",
        "Biped.News",
        "Kinetix AI's KAI robot has 115 degrees of freedom",
        "https://biped.news/article/kinetix-ai-kai-115-dof-humanoid-2026",
        "press",
    ),
    src(
        "shuzi-huaxia-home",
        "数字华夏",
        "数字华夏 home page",
        "https://www.digit.com.cn/",
    ),
    src(
        "shuzi-huaxia-contact",
        "数字华夏",
        "Contact page",
        "https://www.digit.com.cn/ContactUs.html",
    ),
    src(
        "ufactory-joints",
        "UFactory",
        "UFactory joint parameters",
        "https://docs.supportarticle.ufactory.cc/support_articles/hardware/ufactory-joint-parameters.html",
    ),
    src(
        "ufactory-contact",
        "UFactory",
        "Contact UFactory (Chinese page)",
        "https://www.ufactory.cc/zh-cn/contact",
    ),
    src(
        "elephant-modules",
        "Elephant Robotics",
        "Joint modules, MC and MS series",
        "https://www.elephantrobotics.com/robotic-module/",
    ),
    src(
        "elephant-intro",
        "Elephant Robotics",
        "Company introduction",
        "https://docs.elephantrobotics.com/docs/mycobot-pi-en/1-elephant/1.1-introduction.html",
    ),
];
