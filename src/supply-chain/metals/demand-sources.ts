// Sources behind /metals/market (./demand.ts), each opened and read. Where a
// report was read from a copy or through another page, the url is the page that
// was read and the title says whose figures it relays.

// Structural copy of SourceRef: importing the type from ../sources would make
// an import cycle, since ../sources spreads this list into SOURCES.
interface DemandSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    accessed: string;
    kind: "government" | "industry-report" | "press" | "academic" | "company-site";
    reuse: "open" | "facts" | "restricted";
}

function read(
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: DemandSource["kind"],
    reuse: DemandSource["reuse"],
): DemandSource {
    return { id, publisher, title, url, kind, reuse, accessed: "2026-12-29" };
}

export const METAL_DEMAND_SOURCES: DemandSource[] = [
    // CC BY 4.0.
    read(
        "iea-ree-pathways-2026",
        "IEA (copy hosted by Sprott)",
        "Rare Earth Elements: Pathways to secure and diversified supply chains, April 2026",
        "https://api.sprott.com/media/1c4duaig/rareearthelementspathwaystosecureanddiversifiedsupplychains.pdf",
        "government",
        "open",
    ),
    // US federal work, public domain.
    read(
        "doe-magnet-deep-dive-2022",
        "US Department of Energy",
        "Rare Earth Permanent Magnets: Supply Chain Deep Dive Assessment, February 2022",
        "https://www.osti.gov/servlets/purl/1871577",
        "government",
        "open",
    ),
    read(
        "scrreen-ree-2023",
        "SCRREEN2 (EU Horizon project)",
        "Factsheet: rare earth elements, 2023",
        "https://scrreen.eu/wp-content/uploads/2023/08/SCRREEN2_factsheets_REE-EUROSTAT.pdf",
        "academic",
        "facts",
    ),
    // CC BY 4.0.
    read(
        "mdpi-ndfeb-uses-2023",
        "Minerals (MDPI)",
        "NdFeB permanent magnet uses, projected growth rates and Nd plus Dy demands across end-use sectors through 2050",
        "https://doi.org/10.3390/min13101274",
        "academic",
        "open",
    ),
    read(
        "vester-cobalt-uses-2026",
        "Vester (relays the Cobalt Institute and the IEA)",
        "Cobalt uses",
        "https://vester.si/our-elements/elements/cobalt/uses/",
        "company-site",
        "facts",
    ),
    read(
        "mining-cobalt-demand-2025",
        "Mining.com",
        "Cobalt demand to outpace supply by early 2030s, says Cobalt Institute",
        "https://www.mining.com/cobalt-demand-to-outpace-supply-by-early-2030s-says-cobalt-institute/",
        "press",
        "facts",
    ),
    read(
        "mining-mckinsey-ree-2025",
        "Mining.com",
        "Demand for magnetic REEs to triple by 2035: McKinsey",
        "https://www.mining.com/demand-for-magnetic-rees-to-triple-by-2035-mckinsey/",
        "press",
        "facts",
    ),
    read(
        "mining-adamas-magnets-2023",
        "Mining.com",
        "Supply of rare earth magnets won't keep up with demand by 2040 (Adamas Intelligence)",
        "https://www.mining.com/supply-of-rare-earth-magnets-wont-keep-with-demand-by-2040-report/",
        "press",
        "facts",
    ),
    read(
        "adamas-magnet-outlook-2024",
        "Adamas Intelligence",
        "New report: Rare Earth Magnet Market Outlook to 2040, August 2024",
        "https://www.adamasintel.com/new-report-rare-earth-magnet-market-outlook-to-2040/",
        "industry-report",
        "facts",
    ),
    read(
        "mnm-ree-magnets-2025",
        "MarketsandMarkets",
        "Rare earth magnets market worth $30.01 billion by 2030 (press release)",
        "https://www.globenewswire.com/news-release/2025/12/02/3197828/0/en/Rare-Earth-Magnets-Market-worth-30-01-billion-by-2030-at-6-4-says-MarketsandMarkets.html",
        "industry-report",
        "restricted",
    ),
    read(
        "fai-robot-magnets-2026",
        "Foundation for American Innovation",
        "The robot boom has a magnet problem, September 2026",
        "https://policygradients.thefai.org/p/the-robot-boom-has-a-magnet-problem",
        "industry-report",
        "facts",
    ),
];
