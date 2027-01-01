import type { CountryContent } from "../types";

// /italy: stage shares and the named clusters the map zooms to. Cluster
// boxes are plain geography ([minLat, minLon, maxLat, maxLon]).

export const ITALY_PAGE: CountryContent = {
    code: "IT",
    asOf: "December 2026",
    fewShares: true,
    name: "Italy",
    lede: "Gearbox and motor makers line the Via Emilia and humanoid builders work in Genoa and Brianza, but the humanoid joints we could trace use foreign drives, motors and reducers.",
    // 8 links count as supply; NEURA and Generative Bionics deals are still plans.
    gate: { companies: 34, sites: 45, links: 19, supplyLinks: 7 },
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
                note: "USGS lists no rare earth mine production in Italy.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation output",
            gap: {
                text: "Itelyum runs a magnet recycling pilot at Ceccano. A plant for up to 2,000 tonnes of magnets a year was approved in June 2026; no start of building was found.",
                sources: ["euronews-inspiree-2026", "nova-inspiree-2026"],
            },
        },
        {
            stage: "motor",
            of: "world servo and torque motor output",
            gap: {
                text: "Italy makes torque motors, stators, winding wire and winding machines. No source gives its share.",
                sources: [
                    "directindustry-phase",
                    "teleborsa-egla-9m-2026",
                    "automa-marsilli",
                ],
            },
        },
        {
            stage: "gearing",
            of: "world gearbox output",
            gap: {
                text: "Bonfiglioli makes precision planetary gearboxes for robots. No source gives Italy's share, and no Italian maker of strain wave reducers was found.",
                sources: ["bonfiglioli-profile", "logisticsbusiness-bonfiglioli-abb"],
            },
        },
        {
            stage: "screw",
            of: "world ball and roller screw output",
            gap: {
                text: "Umbragroup makes ball screws, mostly for aircraft, and Moog makes roller screws near Bergamo. No source gives Italy's share.",
                sources: ["aiad-umbragroup", "moog-roller-screws-2023"],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            share: {
                value: 0.013,
                unit: "fraction",
                sources: ["ifr-italy-2026", "ifr-executive-summary-2026"],
                asOf: "2025",
                confidence: "modeled",
                note: "About 7,800 of 603,307 robots installed in 2025, down 11% on the year. Counts robots installed, not made.",
            },
        },
    ],
    clusters: [
        {
            id: "via-emilia",
            label: "Via Emilia",
            bbox: [44.3, 10.35, 44.9, 11.8],
            blurb: "Gearboxes and motors from Reggio Emilia to Bologna, with the machines that grind gears.",
        },
        {
            id: "genoa",
            label: "Genoa",
            bbox: [44.3, 8.7, 44.65, 9.15],
            blurb: "IIT, its humanoid spin-off Generative Bionics, and two motor makers.",
        },
        {
            id: "milan-brianza",
            label: "Milan and Brianza",
            bbox: [45.4, 8.9, 45.75, 9.5],
            blurb: "Oversonic's humanoids, Rollon's linear axes, motor laminations and STMicroelectronics chips.",
        },
        {
            id: "turin",
            label: "Turin",
            bbox: [44.8, 7.35, 45.2, 7.8],
            blurb: "Comau's robots and SKF's super-precision bearings.",
        },
        {
            id: "tuscany",
            label: "Pisa and Arezzo",
            bbox: [43.35, 10.3, 43.85, 12.0],
            blurb: "Two makers of robot hands, and SECO's computer modules.",
        },
    ],
};
