import { type Currency, toUsd } from "./money";
import type { CncSourceId } from "./sources";

// The main CNC machine makers and how much of each one's revenue the machines
// bring in.

export interface CncMaker {
    id: string;
    name: string;
    country: string;
    // The month the twelve-month figures end.
    year: string;
    currency: Currency;
    // Billions of `currency`; null when the company does not publish it.
    revenue: number | null;
    // Billions from CNC machines. "all" when machine tools, with their service
    // and parts, are the company's whole business and it reports no split.
    cnc: number | "all";
    // True when the segment also holds things that are not CNC machines, so
    // the share is the most it can be.
    upTo?: true;
    // What the CNC figure counts.
    counts: string;
    sources: readonly CncSourceId[];
}

const WHOLE = "Whole company";

const MAKERS: readonly CncMaker[] = [
    {
        id: "dmg-mori",
        name: "DMG Mori",
        country: "JP",
        year: "Dec 2025",
        currency: "JPY",
        revenue: 515,
        cnc: "all",
        counts: WHOLE,
        sources: ["dmg-mori-2025"],
    },
    {
        id: "amada",
        name: "Amada",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 437.4,
        cnc: 414.8,
        upTo: true,
        counts: "All machinery, with band saws and service",
        sources: ["amada-2026"],
    },
    {
        id: "trumpf",
        name: "Trumpf",
        country: "DE",
        year: "Jun 2025",
        currency: "EUR",
        revenue: 4.329,
        cnc: 2.4,
        counts: "Machine tools division",
        sources: ["trumpf-2025"],
    },
    {
        id: "makino",
        name: "Makino",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 261.2,
        cnc: "all",
        counts: WHOLE,
        sources: ["makino-2026"],
    },
    {
        id: "okuma",
        name: "Okuma",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 235.9,
        cnc: "all",
        counts: WHOLE,
        sources: ["okuma-2026"],
    },
    {
        id: "jtekt",
        name: "JTEKT",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 1924.9,
        cnc: 210.8,
        counts: "Machine tools segment",
        sources: ["jtekt-2026"],
    },
    {
        id: "dn-solutions",
        name: "DN Solutions",
        country: "KR",
        year: "Dec 2025",
        currency: "KRW",
        revenue: 1803.2,
        cnc: "all",
        counts: WHOLE,
        sources: ["dn-solutions-2025"],
    },
    {
        id: "haas",
        name: "Haas Automation",
        country: "US",
        year: "Undated",
        currency: "USD",
        revenue: 1.2,
        cnc: "all",
        counts: "Whole company, press figure",
        sources: ["haas-sales"],
    },
    {
        id: "tsugami",
        name: "Tsugami",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 129.1,
        cnc: "all",
        counts: WHOLE,
        sources: ["tsugami-2026"],
    },
    {
        id: "fanuc",
        name: "FANUC",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 857.8,
        cnc: 129.6,
        upTo: true,
        counts: "Machines, with moulding. CNC controls are another 24%",
        sources: ["fanuc-2026"],
    },
    {
        id: "create-century",
        name: "Create Century",
        country: "CN",
        year: "Dec 2025",
        currency: "CNY",
        revenue: 5.32,
        cnc: 5.162,
        counts: "CNC machine tools",
        sources: ["create-century-2025"],
    },
    {
        id: "citizen",
        name: "Citizen Watch",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 346.8,
        cnc: 86.3,
        counts: "Machine tools segment",
        sources: ["citizen-2026"],
    },
    {
        id: "haitian-precision",
        name: "Haitian Precision",
        country: "CN",
        year: "Dec 2025",
        currency: "CNY",
        revenue: 3.368,
        cnc: 3.136,
        counts: "Machining centres",
        sources: ["haitian-2025"],
    },
    {
        id: "brother",
        name: "Brother",
        country: "JP",
        year: "Mar 2026",
        currency: "JPY",
        revenue: 893.5,
        cnc: 64.3,
        counts: "Machine tools segment",
        sources: ["brother-machinery-2026", "brother-total-2026"],
    },
    {
        id: "star-micronics",
        name: "Star Micronics",
        country: "JP",
        year: "Dec 2024",
        currency: "JPY",
        revenue: 65,
        cnc: 51.4,
        counts: "Machine tools segment",
        sources: ["star-2024"],
    },
    {
        id: "hurco",
        name: "Hurco",
        country: "US",
        year: "Oct 2025",
        currency: "USD",
        revenue: 0.1786,
        cnc: 0.1423,
        counts: "Machines, without parts and service",
        sources: ["hurco-2025"],
    },
    {
        id: "mazak",
        name: "Yamazaki Mazak",
        country: "JP",
        year: "None",
        currency: "JPY",
        revenue: null,
        cnc: "all",
        counts: "Whole company, private",
        sources: ["mazak-outline"],
    },
];

export const revenueUsd = (m: CncMaker): number | null =>
    m.revenue === null ? null : toUsd(m.revenue, m.currency);

// Revenue from CNC machines in billions of the maker's currency.
export const cncRevenue = (m: CncMaker): number | null =>
    m.cnc === "all" ? m.revenue : m.cnc;

export function cncUsd(m: CncMaker): number | null {
    const v = cncRevenue(m);
    return v === null ? null : toUsd(v, m.currency);
}

export const cncShare = (m: CncMaker): number =>
    m.cnc === "all" || m.revenue === null ? 1 : m.cnc / m.revenue;

// "≤95%", "11%", "~100%": "~" when no split is reported.
export function shareText(m: CncMaker): string {
    const text = `${Math.round(cncShare(m) * 100)}%`;
    return m.cnc === "all" ? `~${text}` : m.upTo ? `≤${text}` : text;
}

// Biggest CNC business first; a maker with no published revenue goes last.
export const CNC_MAKERS: readonly CncMaker[] = [...MAKERS].sort(
    (a, b) => (cncUsd(b) ?? -1) - (cncUsd(a) ?? -1),
);
