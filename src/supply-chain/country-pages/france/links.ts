import type { Confidence } from "../../sourced";

// Supply links that touch French companies and plants: ore and scrap into Lacq
// and La Rochelle, oxides out, and drives and money into French robot makers.
// The Iwatani and JOGMEC links with Caremag are in ../japan-links.
// Structural copy of SupplyLink: importing it from ../../links would make an
// import cycle, since ../../links spreads this list.

interface FranceLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership";
}

export const FRANCE_LINKS: FranceLink[] = [
    {
        from: "brazilian-rare-earths",
        to: "carester",
        what: "Heavy rare earth feed (10-year offtake)",
        sources: ["aap-bre-carester-2025"],
        confidence: "reported",
        note: "Agreed for up to 150 t a year of contained dysprosium and terbium; no delivery found.",
    },
    {
        from: "lindian-resources",
        to: "carester",
        what: "Heavy rare earth products (offtake)",
        sources: ["argus-lindian-carester-2026", "miningweekly-lindian-carester-2026"],
        confidence: "reported",
        note: "Signed in September 2026; it depends on a plant that is still proposed.",
    },
    {
        from: "caremag",
        to: "usa-rare-earth",
        what: "Heavy rare earth oxides (15-year agreement)",
        sources: ["usar-carester-definitive-2026", "usar-q3-2026-release"],
        confidence: "reported",
        note: "Caremag was still under construction in November 2026.",
    },
    {
        from: "usa-rare-earth",
        to: "carester",
        what: "Agreed stake of about 13.6%",
        kind: "investment",
        sources: ["usar-carester-definitive-2026", "mining-usar-carester-stake-2026"],
        confidence: "reported",
        note: "Signed in July 2026; no report of closing was found.",
    },
    {
        from: "carester",
        to: "caremag",
        what: "Parent company of the Lacq plant",
        kind: "investment",
        sources: ["fastmarkets-caremag-2025"],
        confidence: "reported",
    },
    {
        from: "viridis",
        to: "solvay",
        what: "Mixed rare earth carbonate for La Rochelle",
        sources: ["solvay-viridis-2026", "miningtech-viridis-solvay-2026"],
        confidence: "reported",
        note: "Binding deal; deliveries are planned from 2028.",
    },
    {
        from: "cyclic-materials",
        to: "solvay",
        what: "Recycled mixed rare earth oxide for La Rochelle",
        sources: ["solvay-cyclic-2024"],
        confidence: "reported",
    },
    {
        from: "solvay",
        to: "noveon-magnetics",
        what: "NdPr, dysprosium and terbium oxides",
        sources: ["solvay-noveon-2025"],
        confidence: "reported",
        note: "Supply planned from 2026.",
    },
    {
        from: "stmicroelectronics",
        to: "renault-group",
        what: "Silicon carbide power modules for EV motor drives",
        sources: ["euronext-ampere-st-2024"],
        confidence: "reported",
        note: "Agreed in 2024 with Renault's Ampere unit, for supply from 2026.",
    },
    {
        from: "nidec",
        to: "stellantis",
        what: "Emotors, a 50/50 motor venture at Trémery",
        kind: "partnership",
        sources: ["stellantis-tremery-2022", "jde-emotors-2025"],
        confidence: "reported",
    },
    {
        from: "wandercraft",
        to: "renault-group",
        what: "Calvin humanoids for car plants",
        sources: ["intelligentcio-wandercraft-2026"],
        confidence: "reported",
        note: "Renault plans 350 robots by the end of 2027.",
    },
    {
        from: "renault-group",
        to: "wandercraft",
        what: "Minority stake",
        kind: "investment",
        sources: ["renault-wandercraft-2025"],
        confidence: "reported",
        note: "Closed in June 2025.",
    },
    {
        from: "maxon",
        to: "pollen",
        what: "Motors, gearheads and encoders for Reachy 2",
        sources: ["maxon-reachy-2"],
        confidence: "reported",
    },
];
