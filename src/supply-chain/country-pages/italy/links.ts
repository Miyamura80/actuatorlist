import type { Confidence } from "../../sourced";

// Supply links that touch Italian companies: whose drives, motors and reducers
// move their robots, who buys from them, and who owns whom.
// Structural copy of SupplyLink: importing it from ../../links would make an
// import cycle, since ../../links spreads this list.

interface ItalyLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership";
}

export const ITALY_LINKS: ItalyLink[] = [
    {
        from: "synapticon",
        to: "generative-bionics",
        what: "Joint drives for humanoids",
        sources: ["synapticon-generative-bionics", "ca-generative-bionics"],
        confidence: "reported",
        note: "Strategic partnership signed in June 2026; delivery volumes are unverified.",
    },
    {
        from: "synapticon",
        to: "automationware",
        what: "Drives in its robot arms",
        sources: ["synapticon-automationware"],
        confidence: "reported",
    },
    {
        from: "moog",
        to: "iit",
        what: "Motors for ergoCub and hydraulic actuators for HyQReal",
        sources: ["iit-ergocub-joints", "ieee-hyqreal", "moog-iit-lab"],
        confidence: "reported",
        note: "IIT's joint page lists Moog brushless motors in ergoCub's torso and shoulders. IEEE Spectrum reports the HyQReal actuators. The joint lab dates from 2016.",
    },
    {
        from: "harmonic-drive-systems",
        to: "iit",
        what: "Strain wave reducers for ergoCub joints",
        sources: ["iit-ergocub-joints"],
        confidence: "reported",
        note: "IIT names the Harmonic Drive brand, not which group company supplied them.",
    },
    {
        from: "faulhaber",
        to: "iit",
        what: "Micromotors for the ergoCub head",
        sources: ["iit-ergocub-joints"],
        confidence: "reported",
    },
    {
        from: "bonfiglioli",
        to: "abb",
        what: "Planetary gearboxes with servomotors for robot arms",
        sources: ["logisticsbusiness-bonfiglioli-abb", "pt-bonfiglioli-robotics"],
        confidence: "reported",
    },
    {
        from: "laifual",
        to: "servotecnica",
        what: "Strain wave reducers for sale in Italy",
        sources: ["servotecnica-laifual-2026", "servotecnica-laifual-brand"],
        confidence: "reported",
        note: "Distribution since March 2026.",
    },
    {
        from: "seco",
        to: "neura-robotics",
        what: "Computer modules for its robots",
        sources: ["roboticstomorrow-neura-seco", "tnw-neura-seco"],
        confidence: "reported",
        note: "Design and manufacturing partnership of September 2026; no deliveries or volumes are public.",
    },
    {
        from: "comau",
        to: "stellantis",
        what: "Robots for car plants",
        sources: ["electrive-comau-2025"],
        confidence: "reported",
    },
    {
        from: "oversonic",
        to: "stmicroelectronics",
        what: "RoBee humanoids for chip plants",
        sources: ["prnewswire-oversonic-st", "roboticstomorrow-oversonic-st"],
        confidence: "reported",
        note: "Agreement of December 2025; the first RoBee works at ST's packaging and test plant in Malta.",
    },
    {
        from: "agibot",
        to: "sir-robotics",
        what: "AgiBot robots integrated by SIR in Italy",
        kind: "partnership",
        sources: ["agibot-milan-2026", "sole24-sir", "pandaily-sir-agibot"],
        confidence: "reported",
        note: "AgiBot's October 2025 stake deal is with Zhejiang SIR Robotics in China; no change at the Italian company was found.",
    },
    {
        from: "stmicroelectronics",
        to: "oversonic",
        what: "Minority equity stake",
        kind: "investment",
        sources: ["roboticstomorrow-oversonic-stake", "eetasia-st-oversonic"],
        confidence: "reported",
        note: "June 2026, with ENEA Tech Biomedical and SpotInvest.",
    },
    {
        from: "stellantis",
        to: "comau",
        what: "Minority stake, reported at 49.9%",
        kind: "investment",
        sources: ["stellantis-comau-2024", "justauto-comau", "justauto-comau-exit"],
        confidence: "reported",
        note: "One Equity Partners reportedly holds 50.1%, with an option on the rest within three years. No completed exit was found.",
    },
    {
        from: "wolong-electric",
        to: "sir-robotics",
        what: "Majority stake since 2015",
        kind: "investment",
        sources: ["sir-our-company", "sole24-sir"],
        confidence: "reported",
        note: "SIR lists WAMGROUP among the minority holders.",
    },
    {
        from: "iit",
        to: "generative-bionics",
        what: "Exclusive licences to its humanoid technology",
        kind: "partnership",
        sources: ["iit-generative-bionics", "robotreport-generative-bionics"],
        confidence: "reported",
    },
    {
        from: "comau",
        to: "omron",
        what: "Offering their robots together to more industries",
        kind: "partnership",
        sources: ["omron-comau-2026", "robotreport-comau-omron"],
        confidence: "reported",
        note: "Announced May 2026.",
    },
    {
        from: "comau",
        to: "tecnomatic",
        what: "Joint hairpin motor assembly lines",
        kind: "partnership",
        sources: ["comau-tecnomatic-2020"],
        confidence: "reported",
        note: "Announced July 2020.",
    },
    {
        from: "timken",
        to: "teradyne",
        what: "Rollon seventh axis for Universal Robots cobots",
        kind: "partnership",
        sources: ["ur-rollon-ctu"],
        confidence: "reported",
    },
];
