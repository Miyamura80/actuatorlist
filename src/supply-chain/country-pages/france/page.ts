import type { CountryContent } from "../types";

// /france: stage shares and the named clusters the map zooms to. Cluster boxes
// are plain geography ([minLat, minLon, maxLat, maxLon]).

export const FRANCE_PAGE: CountryContent = {
    code: "FR",
    asOf: "December 2026",
    fewShares: true,
    name: "France",
    lede: "France separates magnet rare earths at La Rochelle and is building a second plant at Lacq, with feed and buyers mostly abroad. Renault owns part of Wandercraft and plans to use 350 of its humanoids; we found no source naming who makes their actuators.",
    // Below the shared target. Link counts include the other links of foreign
    // groups with a French plant (SKF, Schaeffler), as on every country page.
    // Most French supply deals are signed but not delivering, so only 6 count as supply.
    gate: { companies: 25, sites: 31, links: 36, supplyLinks: 5 },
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
                note: "USGS lists no rare earth mine production in France.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation",
            gap: {
                text: "Solvay has made NdPr for magnets at La Rochelle since 2025 and planned dysprosium and terbium for autumn 2026; no start was reported. Caremag at Lacq was still being built in November 2026. No source gives France's share.",
                sources: [
                    "smm-solvay-larochelle-2026",
                    "usar-q3-2026-release",
                    "redimin-caremag-2026",
                ],
            },
        },
        {
            stage: "metal-alloy",
            of: "world rare earth metal and alloy output",
            gap: {
                text: "Less Common Metals plans a 3,750 t a year metal and alloy plant at Lacq. No start of building was found.",
                sources: ["mining-lcm-lacq-2026"],
            },
        },
        {
            stage: "magnet",
            of: "world NdFeB magnet output",
            gap: {
                text: "Small so far: MagREEsource makes recycled magnets near Grenoble, and Orano and CEA run a pilot line there. No source gives France's share.",
                sources: ["magnetics-magreesource-2025", "orano-cea-magnets-2025"],
            },
        },
        {
            stage: "motor",
            of: "world electric motor output",
            gap: {
                text: "Renault plans to build a motor with no rare earths at Cléon from the end of 2027, with a stator from China. No source gives France's share.",
                sources: ["electrive-renault-e7a-2026"],
            },
        },
        {
            stage: "bearing",
            of: "world rolling bearing output",
            gap: {
                text: "All the bearing plants found here belong to foreign groups. Schaeffler plans to cut capacity at Haguenau, and SKF has proposed closing Avallon. No source gives France's share.",
                sources: ["evertiq-schaeffler-2026", "spglobal-skf-avallon"],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            share: {
                value: 0.007,
                unit: "fraction",
                sources: ["ifr-eu-2026", "ifr-executive-summary-2026"],
                asOf: "2025",
                confidence: "modeled",
                note: "Computed as about 4,500 installations in France over the world's 603,307 in 2025, both from IFR World Robotics 2026.",
            },
        },
    ],
    clusters: [
        {
            id: "lacq",
            label: "Lacq",
            bbox: [43.25, -0.95, 43.6, -0.35],
            blurb: "Caremag's separation plant, under construction, and the metal plant planned beside it.",
        },
        {
            id: "grenoble",
            label: "Grenoble",
            bbox: [45.05, 5.45, 45.4, 6.0],
            blurb: "Recycled magnets, a magnet pilot line, piezo actuators and ST's Crolles chip plant.",
        },
        {
            id: "savoy",
            label: "Annecy and Savoy",
            bbox: [45.5, 5.8, 46.05, 6.45],
            blurb: "Stäubli's robots in Faverges, with NTN bearings and Ewellix nearby.",
        },
        {
            id: "alsace",
            label: "Alsace",
            bbox: [47.7, 7.1, 48.95, 7.9],
            blurb: "Foreign-owned plants for gearmotors, bearings, guides and ball screws.",
        },
        {
            id: "paris",
            label: "Paris",
            bbox: [48.6, 2.0, 49.0, 2.6],
            blurb: "Wandercraft assembles humanoids here; UMA has unveiled one. Renault has its headquarters nearby.",
        },
    ],
};
