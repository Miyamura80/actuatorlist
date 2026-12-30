import type { CountryContent } from "./types";

// /germany: stage shares and the named clusters the map zooms to. Cluster
// boxes are plain geography ([minLat, minLon, maxLat, maxLon]).

export const GERMANY_PAGE: CountryContent = {
    code: "DE",
    asOf: "December 2026",
    fewShares: true,
    name: "Germany",
    lede: "Germany has makers from magnets to gears and the grinders that cut them, but imports its rare earths. Schaeffler has deals to supply actuators to humanoid makers and to use their robots in its plants.",
    // Below the shared target: one registry pass, only sourced sites and links.
    gate: { companies: 35, sites: 50, links: 28, supplyLinks: 15 },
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
                note: "USGS lists no rare earth mine production in Germany.",
            },
        },
        {
            stage: "metal-alloy",
            of: "world rare earth metal and alloy output",
            gap: {
                text: "Remloy in Bitterfeld and HyProMag in Pforzheim recycle magnets into alloy powder; both belong to Mkango. No source gives Germany's share.",
                sources: [
                    "heraeus-remloy-sale-2026",
                    "spglobal-hypromag-pforzheim-2026",
                ],
            },
        },
        {
            stage: "magnet",
            of: "world NdFeB magnet output",
            gap: {
                text: "VAC makes about 1,000 t a year at Hanau; a non-binding plan would double that by the end of 2029. KfW puts China at about 90% of Germany's magnet imports. No source gives Germany's share.",
                sources: [
                    "finviz-vac-mou-2026",
                    "coloradobiz-vac-2026",
                    "kfw-raw-materials-2025",
                ],
            },
        },
        {
            stage: "gearing",
            of: "world robot reducer market",
            gap: {
                text: "Schaeffler plans to form strain wave gears in volume from 2027, starting in Germany. No source gives Germany's share.",
                sources: [
                    "robotreport-schaeffler-gearboxes-2026",
                    "ran-schaeffler-gearboxes-2026",
                ],
            },
        },
        {
            stage: "screw",
            of: "world planetary roller screw output",
            gap: {
                text: "Bosch Rexroth makes roller and ball screws; EMAG and JUNKER build the grinders. No source gives Germany's share.",
                sources: ["rexroth-plsa", "emag-roller-screws", "junker-humanoid"],
            },
        },
        {
            stage: "robot",
            of: "world industrial robot installations",
            share: {
                value: 0.041,
                unit: "fraction",
                sources: ["ifr-eu-2026", "ifr-executive-summary-2026"],
                asOf: "2025",
                confidence: "modeled",
                note: "Computed as about 24,800 installations in Germany over the world's 603,307 in 2025, both from IFR World Robotics 2026.",
            },
        },
    ],
    clusters: [
        {
            id: "stuttgart",
            label: "Stuttgart and Swabia",
            bbox: [48.45, 8.6, 49.15, 9.85],
            blurb: "Robots, hands and small motors: NEURA, SCHUNK, Festo, FAULHABER and Synapticon.",
        },
        {
            id: "black-forest",
            label: "Black Forest and Upper Rhine",
            bbox: [47.75, 7.75, 49.2, 8.6],
            blurb: "Small motors, planetary gearboxes and grinders in a line of towns down the Rhine.",
        },
        {
            id: "franconia",
            label: "Franconia",
            bbox: [49.4, 9.5, 50.4, 11.1],
            blurb: "Bearings, screws and servo motors: Schaeffler, SKF, Bosch Rexroth, Siemens and WITTENSTEIN.",
        },
        {
            id: "munich-allgaeu",
            label: "Munich and the Allgäu",
            bbox: [47.65, 10.2, 48.45, 12.7],
            blurb: "Robot makers around Munich and Augsburg, with motors, encoders and gear machines nearby.",
        },
        {
            id: "rhine-ruhr",
            label: "Rhine and Ruhr",
            bbox: [50.65, 6.9, 51.6, 7.8],
            blurb: "Electrical steel, winding wire, bonded magnets and polymer bearings.",
        },
        {
            id: "rhine-main",
            label: "Rhine-Main",
            bbox: [49.85, 7.95, 50.45, 9.05],
            blurb: "VAC's magnets at Hanau and Harmonic Drive SE's strain wave gears at Limburg.",
        },
    ],
};
