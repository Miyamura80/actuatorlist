import type { CountryContent } from "./types";

// /uk: stage shares and the named clusters the map zooms to. Cluster boxes
// are plain geography ([minLat, minLon, maxLat, maxLon]).

export const UK_PAGE: CountryContent = {
    code: "GB",
    asOf: "December 2026",
    fewShares: true,
    name: "United Kingdom",
    lede: "The UK turns rare earths into metal and old magnets into new ones, but has no rare earth mine, only a demonstration separation plant, and NSK plans to close its Peterlee bearing plants.",
    // Set for depth of evidence, not size: the UK chain has real holes. Most of
    // its links are plans or joint work, so only 3 count as supply.
    gate: { companies: 18, sites: 24, links: 12, supplyLinks: 2 },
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
                note: "USGS lists no rare earth mine production in the UK.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation",
            gap: {
                text: "Only one demonstration plant was found. Pensana's chief executive said in October 2025 that its Saltend refinery was dropped. Ionic runs a 10 t a year demonstration plant in Belfast and has applied to build a 400 t one.",
                sources: [
                    "argus-saltend-2025",
                    "spglobal-saltend-2025",
                    "miningtech-ionic-belfast-2026",
                ],
            },
        },
        {
            stage: "metal-alloy",
            of: "world rare earth metal and alloy output",
            gap: {
                text: "Less Common Metals makes rare earth metal and alloy in Cheshire, under US ownership since November 2025. No source gives the UK's share.",
                sources: ["barchart-lcm-arnold-2025"],
            },
        },
        {
            stage: "magnet",
            of: "world NdFeB magnet output",
            gap: {
                text: "HyProMag's Birmingham plant opened in January 2026, rated at about 100 t a year on one shift and up to 300 t on more. It was still ramping up in 2026. No source gives the UK's share.",
                sources: [
                    "bham-hypromag-2026",
                    "electrive-hypromag-2026",
                    "projectblue-hypromag-2026",
                ],
            },
        },
        {
            stage: "bearing",
            of: "world rolling bearing output",
            gap: {
                text: "NSK opened talks on ending Peterlee production no later than March 2027 and has proposed closing Newark. No final outcome was found for either. No source gives the UK's share.",
                sources: ["justauto-nsk-uk", "dsm-nsk-newark-2026"],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            gap: {
                text: "The IFR counted a record 3,830 installations in 2023 and expected a sharp fall in 2024. No later UK count was found.",
                sources: ["ifr-uk-2024"],
            },
        },
    ],
    clusters: [
        {
            id: "west-midlands",
            label: "West Midlands",
            bbox: [52.35, -2.25, 52.7, -1.7],
            blurb: "HyProMag's recycled magnets in Birmingham and Moog's rotary actuators in Wolverhampton.",
        },
        {
            id: "severn",
            label: "Severn Vale",
            bbox: [51.55, -2.5, 52.1, -2.0],
            blurb: "Renishaw's encoders and Moog's Tewkesbury actuation plant.",
        },
        {
            id: "south-yorkshire",
            label: "Sheffield and Huddersfield",
            bbox: [53.3, -1.8, 53.7, -1.4],
            blurb: "Magnetic gears, magnet assemblies and fine-pitch gears.",
        },
        {
            id: "north-east",
            label: "North East",
            bbox: [54.7, -1.65, 55.0, -1.25],
            blurb: "Rare-earth-free motors in Washington; NSK plans to close its bearing plants in Peterlee.",
        },
        {
            id: "cambridge",
            label: "Cambridge and Ely",
            bbox: [52.1, 0.0, 52.5, 0.35],
            blurb: "CMR's surgical robots and Cambridge Mechatronics' shape memory actuators.",
        },
        {
            id: "london",
            label: "London",
            bbox: [51.4, -0.3, 51.6, 0.05],
            blurb: "Two robot makers: Humanoid and Shadow Robot.",
        },
    ],
};
