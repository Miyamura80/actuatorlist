import type { Confidence } from "../sourced";

// Supply links that touch Swiss companies: maxon drives into robots and hands, roller
// screws, and who owns whom.
// Structural copy of SupplyLink: importing it from ../links would make an
// import cycle, since ../links spreads this list.

interface SwitzerlandLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership";
}

export const SWITZERLAND_LINKS: SwitzerlandLink[] = [
    {
        from: "maxon",
        to: "anybotics",
        what: "Joint drives for ANYmal",
        sources: ["maxon-anybotics-2020", "robotreport-maxon-anybotics"],
        confidence: "reported",
    },
    {
        from: "maxon",
        to: "hexagon",
        what: "Actuators for the AEON humanoid",
        sources: ["maxon-driven-2025", "hexagon-aeon-2025"],
        confidence: "reported",
        note: "Schaeffler was named as an actuator supplier in 2026.",
    },
    {
        from: "maxon",
        to: "shadow-robot",
        what: "DC motors for the DEX-EE hand",
        sources: ["maxon-shadow-robot"],
        confidence: "reported",
        note: "15 motors per hand.",
    },
    {
        from: "maxon",
        to: "synapticon",
        what: "Minority equity stake",
        kind: "investment",
        sources: ["robotreport-maxon-synapticon-2025"],
        confidence: "reported",
        note: "Announced July 2025; the size is not public.",
    },
    {
        from: "gsa",
        to: "tesla",
        what: "Planetary roller screws for early Optimus actuators",
        sources: ["humanoidguide-roller-screws"],
        confidence: "estimated",
        note: "Reported by one trade site; neither company has confirmed.",
    },
    {
        from: "gsa",
        to: "rollvis",
        what: "Ownership of Rollvis",
        kind: "investment",
        sources: ["humanoidguide-roller-screws"],
        confidence: "estimated",
        note: "Reported by one trade site.",
    },
    {
        from: "heidenhain",
        to: "etel",
        what: "Ownership of ETEL",
        kind: "investment",
        sources: ["polito-etel", "heidenhain-etel"],
        confidence: "reported",
    },
    {
        from: "softbank",
        to: "abb",
        what: "Agreed purchase of ABB Robotics for US$5.375 bn",
        kind: "investment",
        sources: [
            "softbank-abb-robotics-2025",
            "swissinfo-abb-softbank",
            "plcmatrix-abb-eu-2026",
        ],
        confidence: "reported",
        note: "Signed October 2025. The EU cleared it in March 2026; no closing was found by December 2026.",
    },
    {
        from: "bossard",
        to: "teradyne",
        what: "Fasteners for Universal Robots cobots",
        sources: ["bossard-robotics"],
        confidence: "reported",
    },
    {
        from: "diametal",
        to: "affolter",
        what: "Micro gear tooling developed on an Affolter hobbing machine",
        kind: "partnership",
        sources: ["machinemaker-diametal"],
        confidence: "reported",
    },
];
