// Sources for the per-element stage shares and the samarium company lists on
// /metals. Every page was opened on the accessed date.

// Structural copy of SourceRef: importing the type from ../sources would make
// an import cycle, since ../sources spreads this list into SOURCES.
interface StageSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    accessed: string;
    kind: "government" | "industry-report" | "academic" | "press" | "company-site";
    reuse: "open" | "facts" | "restricted";
}

function read(
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: StageSource["kind"],
    reuse: StageSource["reuse"],
): StageSource {
    return { id, publisher, title, url, kind, reuse, accessed: "2026-12-29" };
}

export const METAL_STAGE_SOURCES: StageSource[] = [
    // Per-element and cobalt stage shares
    read(
        "iea-ree-pathways-2026",
        "IEA",
        "Rare earth elements: pathways to secure and diversified supply chains (CC BY 4.0)",
        "https://www.iea.org/files/88d2b060-4c5b-46cc-8727-c60576cb937d/RareearthelementsPathwaystosecureanddiversifiedsupplychains.pdf",
        "government",
        "open",
    ),
    read(
        "iea-gcmo-2026-market",
        "IEA",
        "Global Critical Minerals Outlook 2026: market overview (CC BY 4.0)",
        "https://www.iea.org/reports/global-critical-minerals-outlook-2026/market-overview",
        "government",
        "open",
    ),
    read(
        "usgs-myb-2023-cobalt",
        "USGS",
        "2023 Minerals Yearbook: Cobalt",
        "https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-cobalt.pdf",
        "government",
        "open",
    ),
    read(
        "cobalt-institute-2026",
        "Cobalt Institute",
        "Cobalt Market Report 2025",
        "https://www.cobaltinstitute.org/wp-content/uploads/2026/05/Cobalt-Market-Report-2025.pdf",
        "industry-report",
        "facts",
    ),
    read(
        "eu-crm-study-2023",
        "European Commission",
        "Study on the critical raw materials for the EU 2023",
        "https://webgate.ec.europa.eu/circabc-ewpp/rest/download/5325d0a0-3c9d-4501-a187-57dc742570c4",
        "government",
        "facts",
    ),
    read(
        "spglobal-seg-2026",
        "S&P Global",
        "SEG Market Report: samarium, europium and gadolinium oxides, October 2026",
        "https://www.spglobal.com/content/dam/spglobal/global-assets/en/special-reports/critical-mineral-market-reports/Market%20Report%20-%20SEG%20-%20Oct26.pdf",
        "industry-report",
        "restricted",
    ),
    read(
        "rusi-rare-earths-2026",
        "RUSI",
        "China and Rare Earth Supply Chains (June 2026)",
        "https://static.rusi.org/china-and-rare-earths-supply-chain-june-2026.pdf",
        "academic",
        "facts",
    ),
    read(
        "miningcom-lynas-samarium-2026",
        "Mining.com",
        "Lynas Rare Earths produces first samarium",
        "https://www.mining.com/lynas-rare-earths-produces-first-samarium/",
        "press",
        "facts",
    ),
    // Who makes samarium products outside China
    read(
        "lcm-samarium",
        "Less Common Metals",
        "Samarium alloys",
        "https://lesscommonmetals.com/cast-products/samarium/",
        "company-site",
        "facts",
    ),
    read(
        "santoku-samarium-alloys",
        "Santoku",
        "Samarium magnet alloys",
        "https://www.santoku-corp.co.jp/english/material/002.html",
        "company-site",
        "facts",
    ),
    read(
        "vac-vacomax",
        "VACUUMSCHMELZE",
        "SmCo magnets: VACOMAX",
        "https://vacuumschmelze.com/products/permanent-magnets/smco-magnets-vacomax",
        "company-site",
        "facts",
    ),
    read(
        "shinetsu-rare-earth-magnets",
        "Shin-Etsu Chemical",
        "Shin-Etsu Rare Earth Magnets",
        "https://www.shinetsu-rare-earth-magnet.jp/e/",
        "company-site",
        "facts",
    ),
    read(
        "ucore-samarium-2026",
        "Ucore Rare Metals",
        "Department of War funding for samarium and gadolinium refining, September 2026",
        "https://ucore.com/ucore-secures-additional-us4-6-million-from-u-s-department-of-war-to-advance-samarium-and-gadolinium-refining/",
        "company-site",
        "facts",
    ),
    read(
        "coloradobiz-energy-fuels-2026",
        "ColoradoBiz",
        "Energy Fuels begins $104 million rare earth plant expansion in Utah",
        "https://coloradobiz.com/energy-fuels-rare-earth-plant-expansion-utah/",
        "press",
        "facts",
    ),
];
