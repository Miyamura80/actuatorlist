import type { Confidence, SourceId } from "../../sourced";

// Who sells to, invests in or works with whom around Canadian companies. Each
// link's source names both ends. Structural copy of SupplyLink: ../links
// spreads this list.

interface CanadaLink {
    from: string;
    to: string;
    what: string;
    sources: SourceId[];
    confidence: Confidence;
    note?: string;
    ended?: string;
    kind?: "investment" | "partnership";
}

const link = (
    from: string,
    to: string,
    what: string,
    sources: SourceId[],
    rest: Partial<CanadaLink> = {},
): CanadaLink => ({ from, to, what, sources, confidence: "reported", ...rest });

export const CANADA_LINKS: CanadaLink[] = [
    // Rare earths and magnets
    link(
        "saskatchewan-research-council",
        "realloys",
        "Up to 80% of the expanded plant's NdPr metal and dysprosium and terbium oxides",
        ["sk-realloys-2025", "realloys-src-progress-2026"],
        {
            note: "Preferred supply rights, signed December 2025. The plant is being commissioned; first commercial output is planned for early 2027.",
        },
    ),
    link(
        "vital-metals",
        "saskatchewan-research-council",
        "Stockpiled ore from Nechalacho",
        ["cbc-vital-src-2024", "electricautonomy-ree-deals-2024"],
        { note: "A one-off sale in mid-2024.", ended: "2024-07" },
    ),
    link(
        "cyclic-materials",
        "solvay",
        "Recycled mixed rare earth oxide from Kingston",
        ["solvay-cyclic-2024", "electricautonomy-ree-deals-2024"],
        {
            note: "Agreed June 2024 for deliveries to La Rochelle, France; no later report confirms volumes.",
        },
    ),
    link(
        "neo-performance",
        "schaeffler",
        "Sintered NdFeB magnets",
        ["miningcom-neo-narva-2025", "smm-neo-narva-2025", "emobility-neo-2025"],
        {
            note: "Contract announced when Neo opened its plant in Narva, Estonia, in September 2025. Neo expected first deliveries from Narva in mid-2026; none to Schaeffler is confirmed.",
        },
    ),
    link(
        "neo-performance",
        "cyclic-materials",
        "Recycling of magnet scrap from Neo's European plants",
        ["smm-neo-cyclic-2026"],
        { kind: "partnership", note: "Non-binding memorandum, March 2026." },
    ),
    link(
        "ucore",
        "vac",
        "Planned supply of rare earth oxides",
        ["barchart-ucore-vac-2025"],
        { kind: "partnership", note: "Non-binding memorandum, November 2025." },
    ),
    link(
        "torngat-metals",
        "vac",
        "Planned supply of rare earth oxides from Strange Lake",
        ["cmj-torngat-vac-2025"],
        { kind: "partnership", note: "Non-binding memorandum, August 2025." },
    ),
    // Motors, gears and joints
    link("maxon", "mecademic", "Motors for its small robots", ["mecademic-maxon"]),
    link(
        "linamar",
        "imsystems",
        "Minority stake and exclusive right to make the Archimedes Drive",
        ["newswire-linamar-imsystems-2021"],
        {
            kind: "investment",
            note: "Announced August 2021. Linamar makes the drive only once the design is proven and production needs to scale up; no report of that was found.",
        },
    ),
    // Arms, grippers and robots
    link("kinova", "clearpath", "Robot arms fitted to Husky robots", [
        "clearpath-husky-kinova",
    ]),
    link("robotiq", "teradyne", "Grippers for Universal Robots arms (UR+)", [
        "ur-robotiq-2f85",
    ]),
    link("teradyne", "robotiq", "Universal Robots arms for palletizing cells", [
        "robotiq-palletizing",
        "ur-robotiq-ces-2026",
    ]),
    link("teradyne", "vention", "Universal Robots arms for its robot cells", [
        "robotreport-vention-arms-2026",
    ]),
    link("fanuc", "vention", "Robot arms for its robot cells", [
        "robotreport-vention-arms-2026",
    ]),
    link(
        "magna",
        "sanctuary-ai",
        "Equity stake and factory robot partnership",
        ["robotreport-sanctuary-magna-2024"],
        {
            kind: "investment",
            note: "Magna invested in 2021 and widened the partnership in 2024; Sanctuary has since moved its focus to industrial arms.",
        },
    ),
];
