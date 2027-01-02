import type { SourceReuse } from "../reuse";

// Every source cited on /sc/cnc. Company results, association bulletins and
// news are copyrighted pages we take single figures from, so all are "facts".

export interface CncSource {
    publisher: string;
    title: string;
    url: string;
    reuse: SourceReuse;
    // Publication date, as far as it is known.
    asOf: string;
    // high: the body that counts the figure, or the company's own results.
    // medium: a data site or news article that repeats them.
    confidence: "high" | "medium";
}

const source = (
    publisher: string,
    title: string,
    url: string,
    asOf: string,
    confidence: CncSource["confidence"] = "high",
): CncSource => ({ publisher, title, url, reuse: "facts", asOf, confidence });

export const SOURCES = {
    "jmtba-stats-2019": source(
        "JMTBA",
        "Main machine tool statistics, December 2019 (Japanese)",
        "https://www.jmtba.or.jp/wp-content/uploads/syuyoutoukei1912.pdf",
        "2019-12",
    ),
    "nikkan-2017": source(
        "Nikkan Kogyo Shimbun",
        "Machine tool orders in 2017 (Japanese)",
        "https://www.nikkan.co.jp/articles/view/00457985",
        "2018-01",
        "medium",
    ),
    "jmtba-trends": source(
        "JMTBA",
        "Trends in orders of machine tools",
        "https://jmtba.or.jp/english/wjmtbap/wp-content/uploads/2024/04/Trends-in-Orders-of-Machine-Tools1.pdf",
        "2024-04",
    ),
    "jmtba-notes-2022": source(
        "JMTBA",
        "JMTBA Notes, January 2022",
        "https://www.jmtba.or.jp/english/wjmtbap/wp-content/uploads/JMTBA-NOTES-2022-01.pdf",
        "2022-01",
    ),
    "jmtba-notes-2023": source(
        "JMTBA",
        "JMTBA Notes, January 2023",
        "https://www.jmtba.or.jp/english/wp-content/uploads/JMTBA-NOTES-2023-01.pdf",
        "2023-01",
    ),
    "jmtba-notes-2024": source(
        "JMTBA",
        "JMTBA Notes, January 2024",
        "https://www.jmtba.or.jp/english/wjmtbap/wp-content/uploads/JMTBA-NOTES-2024-01.pdf",
        "2024-01",
    ),
    "freightwaves-2025": source(
        "FreightWaves",
        "Japanese machine tool orders in December 2025",
        "https://www.freightwaves.com/news/japanese-machine-tool-orders-surge-in-december-2025-signaling-robust-industrial-momentum",
        "2026-01",
        "medium",
    ),
    "jmtba-notes-2026": source(
        "JMTBA",
        "JMTBA Notes, January 2026",
        "https://www.jmtba.or.jp/english/wjmtbap/wp-content/uploads/2026/02/JMTBA-NOTES-2026-01.pdf",
        "2026-02",
    ),
    "newswitch-2026": source(
        "Newswitch",
        "Machine tool orders pass 2 trillion yen by November 2026 (Japanese)",
        "https://newswitch.jp/p/51053",
        "2026-12",
        "medium",
    ),
    "jmtba-nc-share": source(
        "JMTBA",
        "Machine tool production in Japan",
        "https://www.jmtba.or.jp/english/wjmtbap/wp-content/uploads/2025/09/MachineTool-Production.pdf",
        "2025-09",
    ),
    "gardner-2016": source(
        "Gardner Intelligence",
        "World Machine Tool Survey 2016",
        "https://www.gardnerweb.com/cdn/cms/2016%20WMTS%20Report.pdf",
        "2016",
    ),
    "gardner-2017": source(
        "Gardner Intelligence",
        "World machine tool consumption in 2016",
        "https://www.gardnerweb.com/articles/world-machine-tool-consumption-falls-28-billion-in-2016",
        "2017",
    ),
    "gardner-2019": source(
        "Production Machining",
        "World Machine Tool Survey: consumption in 2018",
        "https://productionmachining.com/blog/post/2018-global-machine-tool-consumption-up-48(2)",
        "2019",
    ),
    "gardner-2021": source(
        "Modern Machine Shop",
        "World Machine Tool Survey: the 2020 downturn",
        "https://mmsonline.com/articles/pandemic-continues-machine-tool-industry-downturn-but-us-now-a-top-3-producer",
        "2021",
    ),
    "gardner-2022": source(
        "Modern Machine Shop",
        "World Machine Tool Survey: 2021 results",
        "https://mmsonline.com/articles/breaking-news-from-2021-world-machine-tool-survey",
        "2022",
    ),
    "gardner-2024": source(
        "Modern Machine Shop",
        "World machine tool markets in 2023",
        "https://www.mmsonline.com/articles/machine-tool-markets-see-minor-changes-us-sees-growth",
        "2024",
    ),
    "dmg-mori-2025": source(
        "DMG Mori",
        "Results for 2025",
        "https://www.dmgmori.co.jp/corporate/en/ir/ir_library/pdf/fy2025_4shihanki_kessan_e.pdf",
        "2026-02",
    ),
    "trumpf-2025": source(
        "Trumpf",
        "Fiscal year figures 2024/25",
        "https://www.trumpf.com/en_GB/newsroom/fiscal-year-figures-2024-25/",
        "2025-10",
    ),
    "amada-2026": source(
        "Envalith",
        "Amada revenue by segment",
        "https://envalith.com/en/companies/6113/segments",
        "2026",
        "medium",
    ),
    "makino-2026": source(
        "Quartr",
        "Makino Milling Machine, year to March 2026",
        "https://quartr.com/events/makino-milling-machine-co-ltd-6135-q4-2026_FRCz5Vwr",
        "2026",
        "medium",
    ),
    "okuma-2026": source(
        "Okuma",
        "Results for the year to March 2026 (Japanese)",
        "https://finance-frontend-pc-dist.west.edge.storage-yahoo.jp/disclosure/20260512/20260511522622.pdf",
        "2026-05",
    ),
    "jtekt-2026": source(
        "JTEKT",
        "Annual securities report, year to March 2026 (Japanese)",
        "https://www.jtekt.co.jp/assets/uploads/2026/06/files/S100YEL3.pdf",
        "2026-06",
    ),
    "dn-solutions-2025": source(
        "JobKorea",
        "DN Solutions company profile (Korean)",
        "https://m.jobkorea.co.kr/company/16153117",
        "2026",
        "medium",
    ),
    "haas-sales": source(
        "Ventura County Star, on AOL",
        "Haas Automation and its Nevada expansion",
        "https://www.aol.com/articles/haas-automation-committed-ventura-county-123024390.html",
        "2026",
        "medium",
    ),
    "tsugami-2026": source(
        "Tsugami",
        "Results for the year to March 2026 (Japanese)",
        "https://www.tsugami.co.jp/uploads/post/6407/2_1.pdf",
        "2026-05",
    ),
    "fanuc-2026": source(
        "FANUC",
        "Results for the year to March 2026",
        "https://www.fanuc.co.jp/en/ir/announce/pdf/2026/financialresult202603_e.pdf",
        "2026-04",
    ),
    "create-century-2025": source(
        "CFi",
        "Guangdong Create Century revenue by product (Chinese)",
        "https://quote.cfi.cn/jyzj/10945/300083.html",
        "2026",
        "medium",
    ),
    "citizen-2026": source(
        "Envalith",
        "Citizen Watch revenue by segment",
        "https://envalith.com/en/companies/7762/segments",
        "2026",
        "medium",
    ),
    "haitian-2025": source(
        "Stockstar",
        "Ningbo Haitian Precision results for 2025 (Chinese)",
        "https://stock.stockstar.com/RB2026032500007853.shtml",
        "2026-03",
        "medium",
    ),
    "brother-machinery-2026": source(
        "Brother Industries",
        "Results for the year to March 2026, notes",
        "https://download.brother.com/pub/com/investor/accounts/2025/fy2025/2025e-note.pdf",
        "2026-05",
    ),
    "brother-total-2026": source(
        "Quartr",
        "Brother Industries, year to March 2026",
        "https://quartr.com/events/brother-industries-ltd-6448-q4-2026_FtVTGJ9h",
        "2026",
        "medium",
    ),
    "star-2024": source(
        "Star Micronics",
        "Results, with the figures for 2024",
        "https://www.star-m.jp/eng/ir/files/earning_2025_3.pdf",
        "2025",
    ),
    "hurco-2025": source(
        "Hurco",
        "Annual report for the year to October 2025",
        "https://www.sec.gov/Archives/edgar/data/315374/000110465926007240/tm261901d2_ars.pdf",
        "2026",
    ),
    "mazak-outline": source(
        "Mazak",
        "Company outline",
        "https://www.mazak.com/ca-en/about-us/company-outline/",
        "2026",
    ),
} as const satisfies Record<string, CncSource>;

export type CncSourceId = keyof typeof SOURCES;

// Footnote numbers follow registry order.
const IDS = Object.keys(SOURCES) as CncSourceId[];
export const sourceNumber = (id: CncSourceId): number => IDS.indexOf(id) + 1;
