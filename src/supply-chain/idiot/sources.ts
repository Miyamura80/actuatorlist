// Documents behind /idiot. Every one was opened and read on the date below.
//
// Reuse: US Geological Survey and Department of Energy reports and CC BY 4.0
// papers are `open`; laboratory and contractor reports without clear terms,
// and the video, are `facts`.

// Structural copy of SourceRef: importing the type from ../sources would make
// an import cycle, since ../sources spreads this list into SOURCES.
type Kind = "government" | "academic" | "press";
type Reuse = "open" | "facts";

interface IdiotSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    kind: Kind;
    reuse: Reuse;
    accessed: string;
}

const src = (
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: Kind,
    reuse: Reuse,
): IdiotSource => ({ id, publisher, title, url, kind, reuse, accessed: "2026-12-30" });

export const IDIOT_SOURCES: IdiotSource[] = [
    src(
        "youtube-musk-idiot-index",
        "Exclusives (YouTube)",
        "Elon Musk's idiot index, retold in a short video",
        "https://www.youtube.com/watch?v=hIEw-qvKsVw",
        "press",
        "facts",
    ),
    src(
        "scirep-bmg-flexspline-2016",
        "Scientific Reports",
        "Castable Bulk Metallic Glass Strain Wave Gears: Towards Decreasing the Cost of High-Performance Robotics",
        "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5121900/",
        "academic",
        "open",
    ),
    src(
        "osti-magnet-swarf-tea",
        "US Department of Energy (OSTI)",
        "Sustainable Recycling of Rare Earth Elements from NdFeB Magnet Swarf: Techno-Economic and Environmental Perspectives",
        "https://www.osti.gov/servlets/purl/1833543",
        "academic",
        "facts",
    ),
    src(
        "ornl-fessler-magnets-2011",
        "Oak Ridge National Laboratory",
        "Final Report on Assessment of Motor Technologies for Traction Drives of Hybrid and Electric Vehicles (ORNL/TM-2011/73)",
        "https://info.ornl.gov/sites/publications/files/Pub28840.pdf",
        "government",
        "facts",
    ),
    src(
        "ames-ipm-cost-2008",
        "Ames Laboratory",
        "System Cost Analysis for an Interior Permanent Magnet Motor (IS-5191)",
        "https://www.osti.gov/servlets/purl/940187",
        "government",
        "facts",
    ),
    src(
        "ornl-prius-motor-2004",
        "Oak Ridge National Laboratory",
        "PM Motor Parametric Design Analyses for a Hybrid Electric Vehicle Traction Drive Application (ORNL/TM-2004/217)",
        "https://info.ornl.gov/sites/publications/Files/Pub57397.pdf",
        "government",
        "facts",
    ),
    src(
        "usgs-metal-prices-2010",
        "USGS",
        "Metal prices in the United States through 2010 (SIR 2012-5188)",
        "https://pubs.usgs.gov/sir/2012/5188/sir2012-5188.pdf",
        "government",
        "open",
    ),
    src(
        "royalsoc-material-efficiency-2024",
        "Royal Society",
        "Material efficiency at the component level: how much metal can we do without?",
        "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11531901/",
        "academic",
        "open",
    ),
];
