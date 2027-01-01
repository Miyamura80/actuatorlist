import type { SupplyLink } from "../link-kinds";

// Supply links that touch UK companies: rare earth metals and recycled magnets, and
// the stakes held in and by UK firms.

export const UK_LINKS: SupplyLink[] = [
    {
        from: "less-common-metals",
        to: "usa-rare-earth",
        what: "Alloy feedstock for the Stillwater magnet plant",
        sources: ["barchart-lcm-arnold-2025"],
        confidence: "reported",
        note: "Within one group since November 2025.",
    },
    {
        from: "solvay",
        to: "less-common-metals",
        what: "Samarium oxide to be made into metal for Permag",
        kind: "planned",
        sources: ["barchart-lcm-solvay-2025"],
        confidence: "reported",
        note: "Agreed in November 2025; no delivery found.",
    },
    {
        from: "ionic-technologies",
        to: "less-common-metals",
        what: "Recycled rare earth oxides for magnet alloy",
        kind: "partnership",
        sources: ["lcm-ionic-vac"],
        confidence: "reported",
        note: "A joint recycled-magnet project with VAC.",
    },
    {
        from: "less-common-metals",
        to: "vac",
        what: "Recycled alloy for magnets",
        kind: "partnership",
        sources: ["lcm-ionic-vac"],
        confidence: "reported",
        note: "A joint recycled-magnet project with Ionic.",
    },
    {
        from: "hypromag",
        to: "less-common-metals",
        what: "REACT-UK recycled magnet project",
        kind: "partnership",
        sources: ["bham-react-uk-2026"],
        confidence: "reported",
    },
    {
        from: "renishaw",
        to: "rls",
        what: "50% stake",
        kind: "investment",
        sources: ["controleng-rls"],
        confidence: "reported",
    },
    {
        from: "mercedes-benz",
        to: "yasa",
        what: "Ownership of YASA",
        kind: "investment",
        sources: ["yasa-about", "electrive-mercedes-berlin-2026"],
        confidence: "reported",
        note: "Bought in 2021; Mercedes now builds YASA-design motors in Berlin.",
    },
];
