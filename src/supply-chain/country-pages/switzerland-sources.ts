import type { SourceReuse } from "../reuse";

// Sources behind the /switzerland dataset: company sites for headquarters and plants,
// trade press for deals and status. Most were read from search results
// only, so just the opened ones carry an `accessed` date (see SourceRef in ../sources). A
// source used by two of the three European pages is listed once, in the file
// of the country it says most about.

// Structural copy of SourceRef: importing the type from ../sources would make
// an import cycle, since ../sources spreads this list into SOURCES.
type Kind =
    | "government"
    | "filing"
    | "industry-report"
    | "press"
    | "company-site"
    | "reference";

interface SwitzerlandSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    kind: Kind;
    reuse: SourceReuse;
    accessed?: string;
}

function src(
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: Kind,
    reuse: SourceReuse = "facts",
): SwitzerlandSource {
    return { id, publisher, title, url, kind, reuse };
}

// Pages opened and read on the date below; the rest were seen only in search.
const OPENED: ReadonlySet<string> = new Set([
    "maxon-results-2026",
    "maxon-anybotics-2020",
    "maxon-driven-2025",
    "maxon-shadow-robot",
    "maxon-synapticon-2025",
    "ifr-density-2026",
]);

export const SWITZERLAND_SOURCES: SwitzerlandSource[] = [
    src(
        "maxon-results-2026",
        "maxon",
        "New chair of the board and stable fiscal year at maxon",
        "https://www.maxongroup.com/en/news-and-events/news/new-chair-of-the-board-of-directors-and-stable-fiscal-year-at-maxon-301688",
        "company-site",
    ),
    src(
        "maxon-anybotics-2020",
        "maxon",
        "maxon and ANYbotics",
        "https://www.maxongroup.com/en/knowledge-and-support/blog/maxon-and-anybotics-46002",
        "company-site",
    ),
    src(
        "robotreport-maxon-anybotics",
        "The Robot Report",
        "maxon, ANYbotics partner to drive ANYmal legged inspection robot",
        "https://www.therobotreport.com/maxon-anybotics-partner-drives-anymal-legged-inspection-robot/",
        "press",
    ),
    src(
        "hexagon-aeon-2025",
        "Hexagon",
        "Hexagon launches AEON, a humanoid built for industry",
        "https://hexagon.com/company/newsroom/press-releases/2025/hexagon-launches-aeon-a-humanoid-built-for-industry",
        "company-site",
    ),
    src(
        "maxon-driven-2025",
        "maxon",
        "driven magazine, issue 1/2025",
        "https://www.maxongroup.com/assets/public/caas/v1/media/286892/data/d9e3066261c9fc9c7949d573cd26b9d4/driven-0125-e.pdf",
        "company-site",
    ),
    src(
        "maxon-synapticon-2025",
        "maxon",
        "maxon acquires strategic minority stake in Synapticon",
        "https://www.maxongroup.com/en/news-and-events/news/maxon-acquires-strategic-minority-stake-in-synapticon-285238",
        "company-site",
    ),
    src(
        "maxon-shadow-robot",
        "maxon",
        "The most sensitive and durable robot hand yet created",
        "https://www.maxongroup.com/en/knowledge-and-support/blog/the-most-sensitive-and-durable-robot-hand-yet-created-254852",
        "company-site",
    ),
    src(
        "robotreport-maxon-joints-2025",
        "The Robot Report",
        "maxon provides robot joints for high efficiency, precision",
        "https://www.therobotreport.com/rbr50-company-2025/maxon-provides-robot-joints-for-high-efficiency-precision/",
        "press",
    ),
    src(
        "softbank-abb-robotics-2025",
        "SoftBank Group",
        "Acquisition of ABB Ltd's robotics business",
        "https://group.softbank/en/news/press/20251008",
        "company-site",
    ),
    src(
        "swissinfo-abb-softbank",
        "Swissinfo",
        "ABB sells robotics division to SoftBank Group",
        "https://www.swissinfo.ch/eng/workplace/abb-sells-robotics-division-to-softbank-group/90131117",
        "press",
    ),
    src(
        "plcmatrix-abb-eu-2026",
        "PLC Matrix",
        "SoftBank and ABB Robotics: EU approval",
        "https://www.plcmatrix.com/softbank-abb-robotics-eu-approval-spare-parts-transition/",
        "press",
    ),
    src(
        "st-investor-faq",
        "STMicroelectronics",
        "Investor FAQs",
        "https://investors.st.com/resources/faqs",
        "company-site",
    ),
    src(
        "st-governance-2022",
        "STMicroelectronics",
        "Sustainability report 2022: governance",
        "https://sustainabilityreports.st.com/sr22/company/governance.html",
        "company-site",
    ),
    src(
        "a3-gudel-tracks",
        "Association for Advancing Automation",
        "Güdel introduces next generation of overhead tracks for robots",
        "https://www.automate.org/news/gudel-introduces-next-generation-overhead-tracks-for-robots",
        "press",
    ),
    src(
        "dw-rollvis",
        "Design World",
        "Leadership in engineering: Rollvis Swiss",
        "https://www.designworldonline.com/leadership-companies/rollvis-swiss/",
        "press",
    ),
    src(
        "kompass-rollvis",
        "Kompass",
        "Rollvis SA",
        "https://ch.kompass.com/c/rollvis-sa/ch036014/",
        "reference",
    ),
    src(
        "kompass-gsa",
        "Kompass",
        "GSA AG",
        "https://ch.kompass.com/c/gsa-ag/ch045693/",
        "reference",
    ),
    src(
        "ip-gsa-screws",
        "Industrial Production",
        "Screw drives from GSA",
        "https://www.industrial-production.de/drive-technology/screw-drives-from-gsa.htm?thema=screw-drives",
        "press",
    ),
    src(
        "wiki-reishauer",
        "Wikipedia",
        "Reishauer",
        "https://en.wikipedia.org/wiki/Reishauer",
        "reference",
        "open",
    ),
    src(
        "gza-reishauer",
        "Greater Zurich Area",
        "Reishauer",
        "https://www.greaterzuricharea.com/en/node/6154",
        "reference",
    ),
    src(
        "klingelnberg-locations",
        "Klingelnberg",
        "Locations",
        "https://klingelnberg.com/en/company/locations",
        "company-site",
    ),
    src(
        "moneycab-klingelnberg-2026",
        "Moneycab",
        "Takeover offer for Klingelnberg",
        "https://www.moneycab.com/schweiz/klingelnberg-soll-uebernommen-und-von-der-boerse-genommen-werden/",
        "press",
    ),
    src(
        "gza-klingelnberg-robots",
        "Greater Zurich Area",
        "Klingelnberg: making robot construction easier",
        "https://www.greaterzuricharea.com/en/news/klingelnberg-making-robot-construction-easier",
        "press",
    ),
    src(
        "geartech-affolter-2026",
        "Gear Technology",
        "Affolter Group expands capacity, positions for growth in robotics",
        "https://www.geartechnology.com/affolter-group-expands-capacity-positions-for-growth-in-robotics-and-high-precision-markets",
        "press",
    ),
    src(
        "machinemaker-diametal",
        "The Machine Maker",
        "DIAMETAL and Affolter on micro gears for robot drives",
        "https://themachinemaker.com/?p=114006",
        "press",
    ),
    src(
        "wiley-faulhaber-merger-2023",
        "Wiley Industry News",
        "Faulhaber merges its Swiss sites",
        "https://wileyindustrynews.com/de/news/faulhaber-schliesst-schweizer-standorte-zusammen",
        "press",
    ),
    src(
        "ip-faulhaber-merger",
        "Industrial Production",
        "Company merger in Switzerland",
        "https://www.industrial-production.de/drive-technology/company-merger-in-switzerland-drive-systems-equipped-for-the-future.htm?thema=motors",
        "press",
    ),
    src(
        "globalspec-mps",
        "GlobalSpec",
        "MPS Micro Precision Systems AG",
        "https://www.globalspec.com/supplier/profile/MPSMicroPrecisionSystemsAG",
        "reference",
    ),
    src(
        "polito-etel",
        "Politecnico di Torino",
        "Industrial seminar by ETEL",
        "https://www.peic.polito.it/content/download/1887/12300/file/INDUSTRIAL SEMINARY_PEIC_010622_AULA8C.pdf",
        "reference",
    ),
    src(
        "heidenhain-etel",
        "HEIDENHAIN",
        "Motion control systems from ETEL",
        "https://www.heidenhain.us/lp/etel/",
        "company-site",
    ),
    src(
        "directindustry-portescap",
        "DirectIndustry",
        "Portescap company profile",
        "https://www.directindustry.com/soc/portescap-s-a-24824.html",
        "reference",
    ),
    {
        ...src(
            "sonceboz-footprint",
            "Sonceboz",
            "Global footprint",
            "https://sonceboz.com/global-footprint/",
            "company-site",
        ),
        accessed: "2027-01-01",
    },
    {
        ...src(
            "sonceboz-products",
            "Sonceboz",
            "Actuators and motors",
            "https://sonceboz.com/about/",
            "company-site",
        ),
        accessed: "2027-01-01",
    },
    src(
        "sonceboz-ifa",
        "IFA Berlin",
        "Exhibitor: Sonceboz SA",
        "https://www.ifa-berlin.com/exhibitors/sonceboz-sa",
        "reference",
    ),
    src(
        "schneeberger-about",
        "SCHNEEBERGER",
        "About us",
        "https://schneeberger.com/en/company/about-us",
        "company-site",
    ),
    src(
        "arnold-evolution",
        "Arnold Magnetic Technologies",
        "The evolution of Arnold",
        "https://www.arnoldmagnetics.com/wp-content/uploads/2025/01/Evolution-of-Arnold-FINAL.pdf",
        "company-site",
    ),
    src(
        "bossard-robotics",
        "Bossard",
        "Robotics",
        "https://www.bossard.com/ch-en/industries/robotics/",
        "company-site",
    ),
    src(
        "wiki-bossard",
        "Wikipedia",
        "Bossard Group",
        "https://en.wikipedia.org/wiki/Bossard_Group",
        "reference",
        "open",
    ),
    src(
        "siliconangle-mimic-2025",
        "SiliconANGLE",
        "mimic raises $16M for dexterous robot hands",
        "https://siliconangle.com/2025/11/04/mimic-raises-16m-build-ai-models-human-like-robotic-hands/",
        "press",
    ),
    src(
        "ifr-density-2026",
        "International Federation of Robotics",
        "Robot density surges in Europe, Asia and Americas",
        "https://ifr.org/ifr-press-releases/news/robot-density-surges-in-europe-asia-and-americas",
        "industry-report",
    ),
].map((s) => (OPENED.has(s.id) ? { ...s, accessed: "2026-12-30" } : s));
