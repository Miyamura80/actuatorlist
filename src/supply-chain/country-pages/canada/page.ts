import type { CountryContent } from "../types";

// /canada: stage shares and the named clusters the map zooms to. Cluster boxes
// are plain geography ([minLat, minLon, maxLat, maxLon]).

export const CANADA_PAGE: CountryContent = {
    code: "CA",
    asOf: "December 2026",
    fewShares: true,
    name: "Canada",
    lede: "Canada mines no rare earths today and has no known magnet factory, but it is building refining and recycling plants, and several of its robot makers design their own actuators.",
    // Set for depth of evidence, not size: the Canadian chain has real holes.
    gate: { companies: 27, sites: 35, links: 23, supplyLinks: 13 },
    stages: [
        {
            stage: "mining",
            of: "world rare earth mine output",
            share: {
                value: 0,
                unit: "fraction",
                sources: ["usgs-mcs-2026-ree"],
                asOf: "2025",
                confidence: "reported",
                note: "USGS lists no Canadian mine production in 2024 or 2025, against reserves of 830,000 t.",
            },
        },
        {
            stage: "separation",
            of: "world rare earth separation",
            gap: {
                text: "The only plants found running are demonstration plants in Kingston. The Saskatchewan Research Council's larger plant is being commissioned, with full operation planned for 2027. Ucore and Aclara plan their commercial plants in Louisiana. No source gives Canada's share.",
                sources: [
                    "src-ree-facility",
                    "bw-cyclic-hub100-2024",
                    "miningweekly-ucore-ndpr-2026",
                    "ucore-smc",
                    "chemeng-aclara-2025",
                ],
            },
        },
        {
            stage: "metal-alloy",
            of: "world rare earth metal and alloy output",
            gap: {
                text: "The Saskatchewan Research Council first made rare earth metal at commercial scale in 2024. Its plant is designed for 400 t of NdPr metal a year. No source gives Canada's share.",
                sources: ["src-first-metal-2024"],
            },
        },
        {
            stage: "magnet",
            of: "world NdFeB magnet output",
            gap: {
                text: "No NdFeB magnet plant was found in Canada, running or announced. Neo is based in Toronto but makes its sintered magnets in Estonia.",
                sources: ["miningweekly-neo-narva-2026"],
            },
        },
        {
            stage: "motor",
            of: "world servo motor output",
            gap: {
                text: "No Canadian maker of robot motors was found. TM4 near Montreal develops motors for buses and heavy vehicles, and Mecademic uses maxon motors from Switzerland.",
                sources: ["hydroquebec-tm4-2025", "mecademic-maxon"],
            },
        },
        {
            stage: "actuator",
            of: "world robot actuator output",
            gap: {
                text: "Kinova, Axibo, Mirsee and Exonetik design their own actuators. No source gives volumes, and the humanoid makers are at the prototype stage.",
                sources: [
                    "kinova-actuators",
                    "originofbots-axibo-2026",
                    "ctv-mirsee",
                    "mitacs-exonetik",
                ],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            share: {
                value: 0.007,
                unit: "fraction",
                sources: ["ifr-world-robotics-2026"],
                asOf: "2025",
                confidence: "modeled",
                note: "Our division of the IFR's rounded counts: almost 4,000 robots installed in Canada, over 600,000 worldwide. These are robots bought, not built.",
            },
        },
    ],
    clusters: [
        {
            id: "southern-ontario",
            label: "Southern Ontario",
            bbox: [42.95, -81.2, 44.1, -79.1],
            blurb: "Mobile robots, humanoid prototypes, gears and bearings from Toronto to Stratford, with Magna and Linamar.",
        },
        {
            id: "kingston",
            label: "Kingston",
            bbox: [44.0, -76.8, 44.45, -76.2],
            blurb: "Rare earth recycling and separation, at demonstration scale so far.",
        },
        {
            id: "montreal",
            label: "Montreal and Sherbrooke",
            bbox: [45.2, -74.1, 45.75, -71.7],
            blurb: "Kinova's arms and actuators, Exonetik's magnetic-fluid actuators, small robots, robot cells and force-feedback controllers.",
        },
        {
            id: "saskatoon",
            label: "Saskatoon",
            bbox: [51.8, -107.2, 52.45, -106.1],
            blurb: "The Saskatchewan Research Council's rare earth plant, in commissioning.",
        },
        {
            id: "vancouver",
            label: "Vancouver",
            bbox: [49.0, -123.4, 49.45, -122.4],
            blurb: "Sanctuary AI's robot hand, Zaber's linear actuators and Defense Metals' head office.",
        },
        {
            id: "halifax",
            label: "Halifax",
            bbox: [44.5, -63.9, 44.9, -63.3],
            blurb: "Moog's slip rings in Dartmouth and Ucore's head office.",
        },
    ],
};
