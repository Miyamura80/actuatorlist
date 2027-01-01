import { CANADA_LINKS } from "./country-pages/canada/links";
import { CHINA_LINKS } from "./country-pages/china-links";
import { FRANCE_LINKS } from "./country-pages/france/links";
import { GERMANY_LINKS } from "./country-pages/germany-links";
import { ITALY_LINKS } from "./country-pages/italy/links";
import { JAPAN_LINKS } from "./country-pages/japan-links";
import { KOREA_LINKS } from "./country-pages/korea-links";
import { SWITZERLAND_LINKS } from "./country-pages/switzerland-links";
import { TAIWAN_LINKS } from "./country-pages/taiwan/links";
import { UK_LINKS } from "./country-pages/uk-links";
import { US_LINKS } from "./country-pages/us-links";
import type { SupplyLink } from "./link-kinds";

// Who sells what to whom. Used by country arcs and BOM graphs. A link marked
// "estimated" rests on an estimate or on the trade press. A link with `ended`
// is historical: kept for the record, never drawn as a current flow. `kind`
// says what flows, if anything: see ./link-kinds.

export const SUPPLY_LINKS: SupplyLink[] = [
    {
        from: "mp-materials",
        to: "shenghe-resources",
        what: "Rare earth concentrate (offtake)",
        sources: ["mp-10q-q1-2025", "alcircle-crg-shenghe-2026"],
        confidence: "reported",
        note: "MP halted shipments to China in April 2025.",
        ended: "2025-04",
    },
    {
        from: "china-northern-rare-earth",
        to: "jl-mag",
        what: "Rare earth raw materials (long-term agreement)",
        sources: ["jlmag-about"],
        confidence: "reported",
    },
    {
        from: "china-rare-earth-group",
        to: "jl-mag",
        what: "Rare earth raw materials (long-term agreement)",
        sources: ["jlmag-about"],
        confidence: "reported",
    },
    {
        from: "hyundai-mobis",
        to: "boston-dynamics",
        what: "Actuators for the production Atlas humanoid",
        kind: "planned",
        sources: ["mobis-boston-dynamics-2026", "mt-mobis-q3-2026"],
        confidence: "reported",
        note: "Agreed in January 2026 for Atlas mass production. In October Mobis said it would start making prototypes in November; no delivery found.",
    },
    {
        from: "nabtesco",
        to: "fanuc",
        what: "RV precision reduction gears",
        sources: ["bloomberg-japangov-robots"],
        confidence: "reported",
    },
    {
        from: "nabtesco",
        to: "yaskawa",
        what: "RV precision reduction gears",
        sources: ["bloomberg-japangov-robots"],
        confidence: "reported",
    },
    {
        from: "leaderdrive",
        to: "ubtech",
        what: "Harmonic reducers",
        sources: ["gasgoo-leaderdrive-ipo-2026"],
        confidence: "reported",
    },
    {
        from: "leaderdrive",
        to: "agibot",
        what: "Harmonic reducers",
        sources: ["gasgoo-leaderdrive-ipo-2026"],
        confidence: "reported",
    },
    {
        from: "tuopu-group",
        to: "tesla",
        what: "Optimus actuator assemblies",
        sources: ["cnevpost-optimus-audits-2026"],
        kind: "unconfirmed",
        confidence: "estimated",
        note: "Supplier audits and orders reported by Chinese media; Tesla has not confirmed.",
    },
    ...JAPAN_LINKS,
    ...KOREA_LINKS,
    ...CHINA_LINKS,
    ...US_LINKS,
    ...GERMANY_LINKS,
    ...SWITZERLAND_LINKS,
    ...UK_LINKS,
    ...TAIWAN_LINKS,
    ...CANADA_LINKS,
    ...FRANCE_LINKS,
    ...ITALY_LINKS,
];
