import type { CountryContent } from "../types";

// /taiwan: stage notes and the named clusters the map zooms to. Cluster boxes
// are plain geography ([minLat, minLon, maxLat, maxLon]).

export const TAIWAN_PAGE: CountryContent = {
    code: "TW",
    asOf: "December 2026",
    fewShares: true,
    name: "Taiwan",
    lede: "Taichung makes the screws, guides and gears. In the north, electronics groups such as Delta, TECO and Foxconn are adding motors, joints and robots.",
    // Set just under the measured counts: depth of evidence, not size.
    gate: { companies: 22, sites: 28, links: 18, supplyLinks: 4 },
    stages: [
        {
            stage: "mining",
            of: "world rare earth mine output",
            share: {
                value: 0,
                unit: "fraction",
                sources: ["usgs-mcs-2026-ree"],
                asOf: "2025",
                confidence: "modeled",
                note: "USGS lists no rare earth mine production in Taiwan.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation",
            gap: {
                text: "ITRI runs an experimental line of about 5 tonnes a year in Hsinchu County and plans a demonstration plant. No commercial separation was found.",
                sources: [
                    "focus-itri-rare-earth-2026",
                    "taipeitimes-itri-rare-earth-2026",
                ],
            },
        },
        {
            stage: "magnet",
            of: "world NdFeB magnet output",
            gap: {
                text: "No NdFeB magnet factory could be confirmed. MIRDC signed a magnet moulding agreement with Aichi Steel in June 2026.",
                sources: ["yam-mirdc-aichi-2026"],
            },
        },
        {
            stage: "motor",
            of: "world servo motor output",
            gap: {
                text: "Delta, TECO, Hiwin Mikrosystem and Fukuta make motors, and all four have shown robot joint parts. No source gives a share.",
                sources: [
                    "taipeitimes-delta-joints-2026",
                    "technews-teco-tjm-2026",
                    "udn-hiwin-joint-module-2026",
                    "cna-fukuta-2026",
                ],
            },
        },
        {
            stage: "gearing",
            of: "world robot reducer output",
            gap: {
                text: "Hota, Apex Dynamics, Turvo, Main Drive, Li Ming and Sesame make planetary or strain wave gears. No source gives a share.",
                sources: [
                    "statementdog-hota-2026",
                    "technews-apex-2025",
                    "udn-turvo-tufx-2026",
                    "chinatimes-mirle-main-drive-2026",
                ],
            },
        },
        {
            stage: "screw",
            of: "world ball screw output",
            gap: {
                text: "HIWIN, TBI Motion and PMI make ball screws. HIWIN said in August 2026 its planetary roller screws were ready for mass production.",
                sources: [
                    "cna-hiwin-humanoid-2026",
                    "ltn-screws-humanoid-2026",
                    "a3-pmi",
                ],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            gap: {
                text: "The IFR counts 302 robots per 10,000 factory workers in 2024, among the ten highest. No installation count was found.",
                sources: ["ifr-density-2026"],
            },
        },
    ],
    clusters: [
        {
            id: "taichung",
            label: "Taichung",
            bbox: [24.1, 120.48, 24.32, 120.72],
            blurb: "Screws, guides and gears close together: HIWIN, PMI, Hota, Apex Dynamics, Turvo and Sesame.",
        },
        {
            id: "taipei-taoyuan",
            label: "Taipei and Taoyuan",
            bbox: [24.83, 121.15, 25.12, 121.7],
            blurb: "Electronics groups moving into robots: Delta, TECO, Foxconn, Quanta and Techman Robot, plus TPI's bearings.",
        },
        {
            id: "hsinchu",
            label: "Hsinchu",
            bbox: [24.7, 120.93, 24.83, 121.1],
            blurb: "Mirle and Main Drive in the science park, and ITRI's rare earth pilot line.",
        },
        {
            id: "tainan-kaohsiung",
            label: "Tainan and Kaohsiung",
            bbox: [22.5, 120.15, 23.25, 120.45],
            blurb: "Chieftek's miniature guides, China Steel's motor steel and two magnet research sites.",
        },
    ],
};
