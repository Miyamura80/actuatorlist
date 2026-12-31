import type { ReuseAllowlist, SourceReuse } from "../supply-chain/reuse";

// Every source cited on /market, keyed by a short id. Bank and market-report
// figures are "restricted" (at most 3 records each): the reports are paid or
// client-only and we cite the few numbers their public summaries give. News,
// statistics summaries and vendor pages are "facts".

export interface MarketSource {
    publisher: string;
    title: string;
    url: string;
    reuse: SourceReuse;
    // Publication month, or the last update we read.
    asOf: string;
    // high: the body that counts the figure. medium: a named analyst's own
    // figure, or one read second-hand. low: a market-report press release
    // whose method is not public.
    confidence: "high" | "medium" | "low";
}

export const SOURCES = {
    "skyquest-actuators": {
        publisher: "SkyQuest",
        title: "Press release: all actuators, 2024 size and 2032 forecast",
        url: "https://www.prnewswire.com/news-releases/actuators-market-to-grow-at-a-cagr-of-7-1-from-2025-to-2032--skyquest-technology-consulting-302524132.html",
        reuse: "restricted",
        asOf: "2025-08",
        confidence: "low",
    },
    "mnm-robotics-automation": {
        publisher: "MarketsandMarkets",
        title: "Press release: robotics and automation actuators, 2022 size and 2027 forecast",
        url: "https://www.prnewswire.com/news-releases/robotics-and-automation-actuators-market-worth-35-8-billion-in-2027--exclusive-report-by-marketsandmarkets-301561667.html",
        reuse: "restricted",
        asOf: "2022-06",
        confidence: "low",
    },
    "valuates-humanoid": {
        publisher: "Valuates Reports",
        title: "Press release: humanoid robot actuators, 2024 size and 2031 forecast (report code QYRE)",
        url: "https://www.prnewswire.com/news-releases/humanoid-robot-actuator-market-to-reach-usd-9-86-billion-by-2031--expanding-at-80-0-cagr--valuates-reports-302659718.html",
        reuse: "restricted",
        asOf: "2026-01",
        confidence: "low",
    },
    "qyresearch-humanoid": {
        publisher: "QYResearch",
        title: "Press release: humanoid robot actuators, 2025 size and 2032 forecast",
        url: "https://www.openpr.com/news/4676165/humanoid-robot-actuator-market-to-surge-at-80-0-cagr",
        reuse: "restricted",
        asOf: "2026-10",
        confidence: "low",
    },
    "dimension-humanoid": {
        publisher: "Dimension Market Research",
        title: "Press release: humanoid robot actuators, 2026 size and 2035 forecast",
        url: "https://www.openpr.com/news/4634592/humanoid-robot-actuators-market-size-to-reach-usd-68-918-4",
        reuse: "restricted",
        asOf: "2026-09",
        confidence: "low",
    },
    "ifr-industrial-2026": {
        publisher: "International Federation of Robotics",
        title: "World Robotics 2026, industrial robots: executive summary",
        url: "https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Industrial_Robots.pdf",
        reuse: "facts",
        asOf: "2026-09",
        confidence: "high",
    },
    "ifr-service-2026": {
        publisher: "International Federation of Robotics",
        title: "World Robotics 2026, service robots: executive summary",
        url: "https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Service_Robots.pdf",
        reuse: "facts",
        asOf: "2026-09",
        confidence: "high",
    },
    "insidedeeptech-ifr": {
        publisher: "Inside Deep Tech",
        title: "Guide to World Robotics 2026: cobots and customer industries",
        url: "https://www.insidedeeptech.com/ifr-world-robotics-2026-603k-installs-five-million-stock-full-guide/",
        reuse: "facts",
        asOf: "2026-09",
        confidence: "medium",
    },
    "interact-cobots-2026": {
        publisher: "Interact Analysis",
        title: "Cobot shipments: yearly growth forecast, 2025 to 2030",
        url: "https://interactanalysis.com/strong-growth-forecast-collaborative-robot-shipments/",
        reuse: "restricted",
        asOf: "2026-06",
        confidence: "medium",
    },
    "interact-robots-2026": {
        publisher: "Interact Analysis",
        title: "Industrial robot shipments: forecast to 2030",
        url: "https://interactanalysis.com/annual-industrial-robot-shipments/",
        reuse: "restricted",
        asOf: "2026",
        confidence: "medium",
    },
    "abi-robots-2025": {
        publisher: "ABI Research",
        title: "Industrial robot shipments: forecast to 2030",
        url: "https://www.prnewswire.com/news-releases/chinese-industrial-robot-makers-challenge-giants-as-market-rockets-to-649-000-units-by-2030--302397589.html",
        reuse: "restricted",
        asOf: "2025-03",
        confidence: "medium",
    },
    "ggii-cobots-2025": {
        publisher: "GGII",
        title: "Cobots sold in China: 2025 ranking and 2030 forecast",
        url: "https://news.qq.com/rain/a/20260312A05V7R00",
        reuse: "facts",
        asOf: "2026-03",
        confidence: "medium",
    },
    "yole-humanoid-2025": {
        publisher: "Yole Group",
        title: "Humanoid robots 2025: units sold in 2030 and 2035, forecast",
        url: "https://www.yolegroup.com/press-release/humanoid-robots-2025-the-race-to-useful-intelligence/",
        reuse: "restricted",
        asOf: "2025-11",
        confidence: "medium",
    },
    "agibot-omdia-2025": {
        publisher: "AgiBot, citing Omdia",
        title: "About 13,000 humanoids shipped in 2025",
        url: "https://www.agibot.com/article/231/detail/33.html",
        reuse: "facts",
        asOf: "2026-01",
        confidence: "medium",
    },
    "telecoms-omdia-2025": {
        publisher: "Telecoms.com, citing Omdia",
        title: "Omdia's table of humanoids shipped in 2024 and 2025, by maker",
        url: "https://www.telecoms.com/ai/humanoid-robot-production-goes-exponential-led-by-china",
        reuse: "facts",
        asOf: "2026-01",
        confidence: "medium",
    },
    "idc-humanoid-2026": {
        publisher: "IDC",
        title: "Humanoid robots in 2026: shipments in 2025",
        url: "https://www.idc.com/resource-center/blog/humanoid-robotics-commercialization-2026/",
        reuse: "facts",
        asOf: "2026-04",
        confidence: "medium",
    },
    "sag-quadruped-2026": {
        publisher: "Smart Analytics Global",
        title: "Quadruped shipments: first halves of 2025 and 2026, 2030 forecast",
        url: "https://smartanalyticsglobal.com/global-quadruped-robot-market-2026-unitree/",
        reuse: "facts",
        asOf: "2026-08",
        confidence: "medium",
    },
    "sag-humanoid-2026": {
        publisher: "Smart Analytics Global",
        title: "Humanoid shipments: first halves of 2025 and 2026, 2026 and 2030 forecasts",
        url: "https://smartanalyticsglobal.com/global-humanoid-robot-shipments-2026-agibot-unitree/",
        reuse: "facts",
        asOf: "2026-08",
        confidence: "medium",
    },
    "counterpoint-humanoid-2025": {
        publisher: "Counterpoint Research",
        title: "Humanoids installed worldwide in 2025",
        url: "https://counterpointresearch.com/default.htm/insights/Global-Humanoid-Robot-Installations-Reach-16,000-Units-in-2025-as-Mass-Production-Picks-Pace",
        reuse: "facts",
        asOf: "2026-01",
        confidence: "medium",
    },
    "goldman-humanoid-2026": {
        publisher: "Embodied Wire on Goldman Sachs",
        title: "Goldman's September 2026 humanoid forecast (news coverage of a client report)",
        url: "https://embodiedwire.com/goldman-humanoid-forecast-2035",
        reuse: "restricted",
        asOf: "2026-09",
        confidence: "medium",
    },
    "embodiedwire-forecasts": {
        publisher: "Embodied Wire",
        title: "Humanoid forecasts against reality: IDC's 2030 figure",
        url: "https://embodiedwire.com/humanoid-forecasts-vs-reality",
        reuse: "facts",
        asOf: "2026-12",
        confidence: "medium",
    },
    "bofa-physical-ai": {
        publisher: "Bank of America Institute",
        title: "Physical AI, part 2: humanoid shipments and parts cost in 2030",
        url: "https://institute.bankofamerica.com/content/dam/transformation/physical-ai-part-2.pdf",
        reuse: "restricted",
        asOf: "2026-03",
        confidence: "medium",
    },
    "36kr-quadrupeds": {
        publisher: "36Kr",
        title: "Robot dogs in 2025: Counterpoint and IDC unit counts",
        url: "https://eu.36kr.com/en/p/3997354861072516",
        reuse: "facts",
        asOf: "2026-09",
        confidence: "medium",
    },
    "evst-arm-anatomy": {
        publisher: "EVST",
        title: "Robot arm anatomy: gear types by axis, six-axis arms and cobots",
        url: "https://www.evsint.com/robotic-arm-structure-parts-joints-anatomy/",
        reuse: "facts",
        asOf: "2026-06",
        confidence: "medium",
    },
    "hkt-differential-drive": {
        publisher: "HKT Robot",
        title: "Differential drive: two motors and planetary gearboxes per mobile robot",
        url: "https://agvmotor.com/blogs/knowledge/agv-differential-drive-unit",
        reuse: "facts",
        asOf: "2026-06",
        confidence: "medium",
    },
    "own-humanoids": {
        publisher: "actuatorlist",
        title: "Humanoid joint map: actuators per robot, by type",
        url: "/humanoids",
        reuse: "open",
        asOf: "2026-12",
        confidence: "medium",
    },
    "own-catalog": {
        publisher: "actuatorlist",
        title: "Actuator catalog: list prices of strain-wave joints",
        url: "/actuators",
        reuse: "open",
        asOf: "2026-12",
        confidence: "low",
    },
    "own-robots": {
        publisher: "actuatorlist",
        title: "Robot catalog: joints per quadruped",
        url: "/robots",
        reuse: "open",
        asOf: "2026-12",
        confidence: "medium",
    },
} as const satisfies Record<string, MarketSource>;

export type MarketSourceId = keyof typeof SOURCES;

export const MARKET_FACTS_ALLOWLIST: ReuseAllowlist<MarketSourceId> = {};

// Footnote numbers follow registry order, so a source keeps its number
// everywhere on the page and in the markdown twin.
const SOURCE_IDS = Object.keys(SOURCES) as MarketSourceId[];
export const sourceNumber = (id: string): number =>
    SOURCE_IDS.indexOf(id as MarketSourceId) + 1;
