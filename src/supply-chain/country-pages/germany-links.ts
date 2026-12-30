import type { Confidence } from "../sourced";

// Supply links that touch German companies: actuator deals with humanoid makers and the
// robots Schaeffler plans to use, motors, gears and encoders into robot joints, and tie-ups.
// Structural copy of SupplyLink: importing it from ../links would make an
// import cycle, since ../links spreads this list.

interface GermanyLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership";
}

export const GERMANY_LINKS: GermanyLink[] = [
    {
        from: "schaeffler",
        to: "neura-robotics",
        what: "Actuators for NEURA humanoids",
        sources: [
            "heise-schaeffler-neura-2025",
            "computerautomation-schaeffler-neura-2025",
        ],
        confidence: "reported",
        note: "Announced November 2025.",
    },
    {
        from: "neura-robotics",
        to: "schaeffler",
        what: "Humanoids for Schaeffler plants",
        sources: [
            "heise-schaeffler-neura-2025",
            "computerautomation-schaeffler-neura-2025",
        ],
        confidence: "reported",
        note: "A plan, not deliveries: a four-digit number of robots by 2035.",
    },
    {
        from: "schaeffler",
        to: "humanoid",
        what: "Joint actuators (preferred supplier through 2031)",
        sources: ["ran-humanoid-schaeffler-2026", "schaeffler-tomorrow-humanoid-2026"],
        confidence: "reported",
        note: "Covers more than half of the joint actuators for the wheeled robots.",
    },
    {
        from: "humanoid",
        to: "schaeffler",
        what: "HMND humanoids for Schaeffler plants",
        sources: ["ran-humanoid-schaeffler-2026"],
        confidence: "reported",
        note: "Plan: 1,000 to 2,000 robots by 2032, starting at two German sites.",
    },
    {
        from: "schaeffler",
        to: "hexagon",
        what: "Actuators for the AEON humanoid",
        sources: ["hexagon-schaeffler-2026", "robotreport-schaeffler-hexagon-2026"],
        confidence: "reported",
    },
    {
        from: "hexagon",
        to: "schaeffler",
        what: "AEON humanoids for Schaeffler plants",
        sources: ["hexagon-schaeffler-2026", "robotreport-schaeffler-hexagon-2026"],
        confidence: "reported",
        note: "Plan: at least 1,000 robots by 2032.",
    },
    {
        from: "hexagon",
        to: "bmw-group",
        what: "AEON humanoid at Plant Leipzig",
        sources: ["hexagon-aeon-leipzig-2026"],
        confidence: "reported",
        note: "Reported in June 2026; volumes are not given.",
    },
    {
        from: "bosch",
        to: "humanoid",
        what: "Contract manufacture of the HMND 01 for Europe",
        sources: ["robotreport-humanoid-bosch-2026", "eweek-humanoid-bosch-2026"],
        confidence: "reported",
        note: "Agreed May 2026 after a March trial at Bühl.",
    },
    {
        from: "humanoid",
        to: "siemens",
        what: "HMND 01 trial at the Erlangen electronics factory",
        kind: "partnership",
        sources: ["robotreport-siemens-humanoid-2026"],
        confidence: "reported",
        note: "A 2026 trial; no order is reported.",
    },
    {
        from: "bosch",
        to: "neura-robotics",
        what: "Joint development of humanoid robots",
        kind: "partnership",
        sources: ["robotreport-neura-bosch-2026"],
        confidence: "reported",
    },
    {
        from: "schunk",
        to: "bosch",
        what: "Joint development of humanoid robot hands",
        kind: "partnership",
        sources: ["schunk-bosch-hands-2026"],
        confidence: "reported",
    },
    {
        from: "tq-robodrive",
        to: "robco",
        what: "ILM-E frameless motors for robot joints",
        sources: ["tq-robco"],
        confidence: "reported",
        note: "RobCo also names Kollmorgen motors for its later joints.",
    },
    {
        from: "regal-rexnord",
        to: "robco",
        what: "Kollmorgen TBM2G frameless motors",
        sources: ["kollmorgen-robco"],
        confidence: "reported",
    },
    {
        from: "regal-rexnord",
        to: "kuka",
        what: "Kollmorgen motors for the KR AGILUS",
        sources: ["a3-kuka-kollmorgen"],
        confidence: "reported",
    },
    {
        from: "rls",
        to: "tq-robodrive",
        what: "Magnetic encoders",
        sources: ["rls-tq-motors"],
        confidence: "reported",
    },
    {
        from: "harmonic-drive-systems",
        to: "teradyne",
        what: "Strain wave units in the UR5 and UR10 arms",
        sources: ["harmonicdrive-se-robotics"],
        confidence: "reported",
        note: "Stated in a Harmonic Drive SE catalogue; the buyer is Teradyne's Universal Robots.",
    },
    {
        from: "neugart",
        to: "fruitcore-robotics",
        what: "Planetary gearboxes for HORST robots",
        sources: ["neugart-robotics"],
        confidence: "reported",
    },
    {
        from: "vac",
        to: "cyclic-materials",
        what: "Magnet production by-products for recycling",
        sources: ["recyclingtoday-cyclic-vac"],
        confidence: "reported",
    },
    {
        from: "stmicroelectronics",
        to: "synapticon",
        what: "Partner programme for motion control",
        kind: "partnership",
        sources: ["st-synapticon"],
        confidence: "reported",
    },
];
