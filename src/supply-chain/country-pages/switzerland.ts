import type { CountryContent } from "./types";

// /switzerland: stage shares and the named clusters the map zooms to. Cluster
// boxes are plain geography ([minLat, minLon, maxLat, maxLon]).

export const SWITZERLAND_PAGE: CountryContent = {
    code: "CH",
    asOf: "December 2026",
    fewShares: true,
    name: "Switzerland",
    lede: "maxon drives move ANYbotics' ANYmal, Hexagon's AEON and Shadow's DEX-EE hand, and Swiss firms build the machines that cut and grind gears.",
    // A small country: the bar is set for depth of evidence, not size.
    gate: { companies: 18, sites: 23, links: 12, supplyLinks: 8 },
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
                note: "USGS lists no rare earth mine production in Switzerland.",
            },
        },
        {
            stage: "magnet",
            of: "world samarium cobalt magnet output",
            gap: {
                text: "Arnold makes samarium cobalt magnets at Lupfig. No Swiss NdFeB maker was found, and no source gives a share.",
                sources: ["arnold-evolution"],
            },
        },
        {
            stage: "motor",
            of: "world small precision motor output",
            gap: {
                text: "maxon shipped 4.6 million products worldwide in 2025. No source gives Switzerland's share.",
                sources: ["maxon-results-2026"],
            },
        },
        {
            stage: "gearing",
            of: "world gear machine tool output",
            gap: {
                text: "Reishauer, Klingelnberg and Affolter make the machines that cut and grind gears. No source gives Switzerland's share.",
                sources: [
                    "wiki-reishauer",
                    "klingelnberg-locations",
                    "geartech-affolter-2026",
                ],
            },
        },
        {
            stage: "screw",
            of: "world planetary roller screw output",
            gap: {
                text: "GSA in Feldbrunnen and Rollvis in Plan-les-Ouates both make planetary roller screws. No source gives Switzerland's share.",
                sources: ["ip-gsa-screws", "dw-rollvis"],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            gap: {
                text: "The IFR ranks Switzerland tenth by density, at 294 robots per 10,000 factory workers in 2024. No installation count was found.",
                sources: ["ifr-density-2026"],
            },
        },
    ],
    clusters: [
        {
            id: "zurich",
            label: "Zurich",
            bbox: [47.3, 8.4, 47.5, 8.7],
            blurb: "Robot makers and labs: ABB Robotics, ANYbotics, mimic and Hexagon, beside two gear machine makers.",
        },
        {
            id: "jura-arc",
            label: "Jura Arc",
            bbox: [46.85, 6.5, 47.3, 7.45],
            blurb: "Micromotors, torque motors and micro gear machines in watchmaking country.",
        },
        {
            id: "mittelland",
            label: "Solothurn and Langenthal",
            bbox: [47.15, 7.5, 47.3, 7.9],
            blurb: "GSA's roller screws, SCHNEEBERGER's guides and Güdel's robot tracks.",
        },
        {
            id: "geneva",
            label: "Plan-les-Ouates, Geneva",
            bbox: [46.1, 6.0, 46.25, 6.25],
            blurb: "Rollvis roller screws and STMicroelectronics' operational headquarters.",
        },
        {
            id: "ticino",
            label: "Ticino",
            bbox: [45.93, 8.75, 46.08, 9.0],
            blurb: "FAULHABER's Swiss micromotor works.",
        },
    ],
};
