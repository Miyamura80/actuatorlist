import type { CountryContent } from "./types";

// /uk: stage shares and the named clusters the map zooms to. Cluster boxes
// are plain geography ([minLat, minLon, maxLat, maxLon]).

export const UK_PAGE: CountryContent = {
    code: "GB",
    asOf: "December 2026",
    name: "United Kingdom",
    lede: "The UK turns rare earths into metal and old magnets into new ones, but has no mine and no commercial refinery, and NSK is closing its Peterlee bearing plants.",
    // Set for depth of evidence, not size: the UK chain has real holes.
    gate: { companies: 18, sites: 24, links: 12, supplyLinks: 8 },
    stages: [
        {
            stage: "mining",
            of: "world rare earth mine output",
            share: {
                value: 0,
                unit: "fraction",
                sources: ["usgs-mcs-2026-ree", "iuk-circular-ree"],
                asOf: "2025",
                confidence: "modeled",
                note: "USGS lists no rare earth mine production in the UK, and Innovate UK sees no viable domestic mining.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation",
            gap: {
                text: "Pensana scrapped its Saltend refinery in October 2025. Ionic runs a 10 t a year demonstration plant in Belfast and has applied to build a 400 t one.",
                sources: ["argus-saltend-2025", "miningtech-ionic-belfast-2026"],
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
                text: "HyProMag's Birmingham plant opened in January 2026 and can recycle up to 300 t a year. No source gives the UK's share.",
                sources: ["bham-hypromag-2026", "electrive-hypromag-2026"],
            },
        },
        {
            stage: "bearing",
            of: "world rolling bearing output",
            gap: {
                text: "NSK plans to close both Peterlee plants by March 2027 and has proposed closing Newark; no final outcome was found. No source gives the UK's share.",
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
            blurb: "Rare-earth-free motors in Washington; NSK's bearing plants in Peterlee are closing.",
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
            blurb: "Robot buyers of actuators: Humanoid and Shadow Robot.",
        },
    ],
};
