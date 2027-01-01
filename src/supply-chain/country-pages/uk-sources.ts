import type { SourceReuse } from "../reuse";

// Sources behind the /uk dataset: company sites for headquarters and plants,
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

interface UkSource {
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
): UkSource {
    return { id, publisher, title, url, kind, reuse };
}

// Pages opened and read on the date below; the rest were seen only in search.
const OPENED: ReadonlySet<string> = new Set([
    "yasa-super-factory-2025",
    "yasa-about",
    "ifr-uk-2024",
]);

export const UK_SOURCES: UkSource[] = [
    src(
        "techeu-humanoid-2026",
        "Tech.eu",
        "UK robotics startup Humanoid hits $1.35B valuation with $152M Series A",
        "https://tech.eu/2026/07/21/uk-robotics-startup-humanoid-hits-135b-valuation-with-152m-series-a/",
        "press",
    ),
    src(
        "barchart-lcm-arnold-2025",
        "Barchart",
        "LCM partners with Arnold Magnetic Technologies to secure rare earth metals supply",
        "https://www.barchart.com/story/news/36451125/usa-rare-earth-subsidiary-lcm-partners-with-arnold-magnetic-technologies-to-secure-rare-earth-metals-supply",
        "press",
    ),
    src(
        "barchart-lcm-solvay-2025",
        "Barchart",
        "Less Common Metals and Solvay sign strategic agreement to supply Permag",
        "https://www.barchart.com/story/news/36226784/usa-rare-earth-subsidiary-less-common-metals-and-solvay-sign-strategic-agreement-to-provide-permag-secure-stable-supply-of-rare-earth-metals",
        "press",
    ),
    src(
        "lcm-ionic-vac",
        "Less Common Metals",
        "LCM, Ionic Rare Earths and Vacuumschmelze unite on recycled rare earth magnets",
        "https://lesscommonmetals.com/less-common-metals-ionic-rare-earths-and-vacuumschmelze-unite-to-develop-100-recycled-rare-earth-magnets/",
        "company-site",
    ),
    src(
        "miningtech-ionic-belfast-2026",
        "Mining Technology",
        "Ionic Rare Earths files Belfast recycling plant application",
        "https://www.mining-technology.com/news/ionic-rare-earths-belfast-recycling-plant-application/",
        "press",
    ),
    src(
        "bham-hypromag-2026",
        "University of Birmingham",
        "World-leading rare earth magnet recycling facility launches in the West Midlands",
        "https://www.birmingham.ac.uk/news/2026/world-leading-rare-earth-magnet-recycling-facility-launches-in-west-midlands",
        "reference",
    ),
    src(
        "electrive-hypromag-2026",
        "electrive",
        "UK rare earth magnet recycling plant opens",
        "https://www.electrive.com/2026/01/15/rare-earth-magnet-recycling-plant-opens-in-the-uk",
        "press",
    ),
    src(
        "bham-react-uk-2026",
        "University of Birmingham",
        "Fully circular UK supply chain for rare earth magnets",
        "https://www.birmingham.ac.uk/news/2026/fully-circular-uk-supply-chain-for-rare-earth-magnets-with-high-grade-automotive-applications",
        "reference",
    ),
    src(
        "argus-saltend-2025",
        "Argus Media",
        "UK rare earth hopes dashed as Saltend refinery scrapped",
        "https://www.argusmedia.com/de/news-and-insights/latest-market-news/2743508-uk-re-hopes-dashed-as-saltend-refinery-scrapped",
        "press",
    ),
    src(
        "spglobal-saltend-2025",
        "S&P Global",
        "UK minerals group warns of investment flight after rare earth project scrapped",
        "https://www.spglobal.com/energy/en/news-research/latest-news/metals/102025-uk-minerals-group-warns-of-investment-flight-after-rare-earth-project-scrapped",
        "press",
    ),
    src(
        "projectblue-hypromag-2026",
        "Project Blue",
        "Mkango, HyProMag and the University of Birmingham open the Tyseley plant",
        "https://projectblue.com/blue/news-analysis/1403/mkango,-hypromag-and-the-university-of-birmingham-open-the-tyseley-rare-earth-magnet-recycling-plant",
        "press",
    ),
    src(
        "wiki-renishaw",
        "Wikipedia",
        "Renishaw plc",
        "https://en.wikipedia.org/wiki/Renishaw_plc",
        "reference",
        "open",
    ),
    src(
        "controleng-rls",
        "Control Engineering",
        "Encoder manufacturer moves to new, larger facility",
        "https://www.controleng.com/encoder-manufacturer-moves-to-new-larger-facility/",
        "press",
    ),
    src(
        "moog-tewkesbury-2023",
        "Moog",
        "Moog announces new factory opening in Tewkesbury",
        "https://moog.com/news/operating-group-news/2023/moog-inc-announces-new-factory-opening-in-tewkesbury.html",
        "company-site",
    ),
    {
        ...src(
            "moog-uk-profile",
            "Moog",
            "UK defence and aerospace capabilities (2026)",
            "https://www.moog.co.uk/content/dam/moog/literature/industries/aerospace-defense/military-aircraft/military-aftermarket/UK-Aerospace-Defense-capabilities-033026.pdf",
            "company-site",
        ),
        accessed: "2027-01-01",
    },
    {
        ...src(
            "moog-power-data",
            "Moog",
            "Power and Data Division: Reading site",
            "https://www.moog.com/content/dam/moog/literature/sdg/space/presentations/moog-power-and-data-overview-presentation.pdf",
            "company-site",
        ),
        accessed: "2027-01-01",
    },
    src(
        "spectrum-shadow",
        "IEEE Spectrum",
        "Robot hand: Shadow Robot Company",
        "https://spectrum.ieee.org/robot-hand-shadow-robot-company",
        "press",
    ),
    src(
        "yasa-super-factory-2025",
        "YASA",
        "YASA UK super factory",
        "https://yasa.com/news/yasa-uk-super-factory/",
        "company-site",
    ),
    src("yasa-about", "YASA", "About YASA", "https://yasa.com/about/", "company-site"),
    src(
        "electrive-yasa-2025",
        "electrive",
        "YASA opens UK's first axial flux e-motor factory",
        "https://www.electrive.com/2025/05/19/yasa-opens-uks-first-axial-flux-e-motor-factory",
        "press",
    ),
    src(
        "bga-reliance",
        "British Gear Association",
        "Reliance Precision",
        "https://www.bga.org.uk/members-database/reliance-precision",
        "reference",
    ),
    src(
        "bw-engineered-arts-2024",
        "Business Wire",
        "Engineered Arts restructures as US company",
        "https://www.businesswire.com/news/home/20241217807895/en/",
        "press",
    ),
    src(
        "engineer-engineered-arts",
        "The Engineer",
        "Behind the scenes at Engineered Arts",
        "https://www.theengineer.co.uk/content/in-depth/behind-the-scenes-at-cornish-robot-specialist-engineered-arts/",
        "press",
    ),
    src(
        "techeu-aem-2026",
        "Tech.eu",
        "Advanced Electric Machines raises £16M",
        "https://tech.eu/2026/08/04/aem-secures-ps16m-to-accelerate-rare-earth-free-electric-motor-innovation/",
        "press",
    ),
    src(
        "dc-aem-contract-2026",
        "Drives & Controls",
        "UK rare-earth-free motor maker wins contract for volume car applications",
        "https://drivesncontrols.com/uk-rare-earth-free-motor-maker-wins-contract-for-volume-car-applications/",
        "press",
    ),
    src(
        "justauto-nsk-uk",
        "Just Auto",
        "NSK to close UK factories",
        "https://www.just-auto.com/news/nsk-to-close-uk-factories/",
        "press",
    ),
    src(
        "dsm-nsk-newark-2026",
        "Design Solutions",
        "NSK Europe enters collective consultation for its Newark site",
        "https://designsolutionsmag.co.uk/nsk-europe-enters-consultation/",
        "press",
    ),
    src(
        "nidec-control-techniques",
        "Nidec",
        "Nidec Control Techniques",
        "https://www.nidec.com/en/corporate/network/group/nidec-controltechniques/",
        "company-site",
    ),
    src(
        "gov-wales-control-techniques",
        "Welsh Government",
        "Visit to major mid Wales employer",
        "https://www.gov.wales/manufacturing-sector-championed-visit-major-mid-wales-employer",
        "government",
        "open",
    ),
    src(
        "maa-nmb-minebea-uk",
        "Midlands Aerospace Alliance",
        "NMB-Minebea UK news",
        "https://midlandsaerospace.org.uk/NMB-Minebea-UK-news-aug17",
        "press",
    ),
    src(
        "globalspec-nmb-lincoln",
        "GlobalSpec",
        "Spherical plain bearing suppliers in Lincoln",
        "https://www.globalspec.com/local/229/C_GB/Lincoln",
        "reference",
    ),
    {
        ...src(
            "cmr-manufacturing-site",
            "CMR Surgical",
            "New manufacturing facility to meet Versius demand",
            "https://cmrsurgical.com/news/cmr-builds-new-manufacturing-site",
            "company-site",
        ),
        accessed: "2027-01-01",
    },
    src(
        "massdevice-cmr-sale",
        "MassDevice",
        "CMR Surgical sale report",
        "https://www.massdevice.com/?p=106911",
        "press",
    ),
    src(
        "endole-holroyd",
        "Endole",
        "Holroyd Precision Ltd",
        "https://open.endole.co.uk/insight/company/05844176-holroyd-precision-ltd",
        "reference",
    ),
    src(
        "hopwood-holroyd",
        "Hopwood Hall College",
        "Governor profile: Holroyd Precision",
        "https://www.hopwood.ac.uk/about/governance/governor-profiles/jordan-beard/",
        "reference",
    ),
    src(
        "ifr-uk-2024",
        "International Federation of Robotics",
        "World Robotics 2024: United Kingdom",
        "https://ifr.org/downloads/press2018/2024-SEP-24_IFR_press_release_World_Robotics_2024_-_UK.pdf",
        "industry-report",
    ),
    src(
        "arnold-about-uk",
        "Arnold Magnetic Technologies",
        "About Arnold",
        "https://www.arnoldmagnetics.com/about/",
        "company-site",
    ),
].map((s) => (OPENED.has(s.id) ? { ...s, accessed: "2026-12-30" } : s));
