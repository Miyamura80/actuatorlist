import type { Confidence, SourceId, Sourced } from "../sourced";
import type { Company } from "./types";

// Companies the /bom teardowns reach that are not in the registry yet, and
// the latest gross margins /bom's margin capture reads for companies that
// are (attached to their records in ./index and ./china).

export function margin(
    value: number,
    sources: SourceId[],
    asOf: string,
    note: string,
    confidence: Confidence = "reported",
): Sourced<number> {
    return { value, unit: "fraction", sources, asOf, confidence, note };
}

export const BOM_MARGINS = {
    sanhua: margin(
        0.284,
        ["stockanalysis-sanhua"],
        "2025",
        "Gross profit CNY 8,806.7 m over revenue CNY 31,011.7 m in 2025; group figure, mostly thermal-management parts.",
        "modeled",
    ),
    tuopu: margin(
        0.1943,
        ["gasgoo-tuopu-2025"],
        "2025",
        "Group gross margin for 2025, mostly automotive parts.",
    ),
    beite: margin(
        0.1948,
        ["stockanalysis-beite"],
        "2025",
        "Latest fiscal year on an aggregator; roller screws are still a small part of a chassis-parts business.",
        "estimated",
    ),
    jlMag: margin(
        0.2047,
        ["stockanalysis-jlmag"],
        "2025",
        "Consolidated gross margin for 2025 on an aggregator (S&P Global data); the company's own report may differ slightly.",
        "estimated",
    ),
    northern: margin(
        0.1175,
        ["stockanalysis-northern-re"],
        "2025",
        "Gross profit about CNY 5.0 bn on revenue of CNY 42.6 bn in 2025, per an aggregator.",
        "estimated",
    ),
    leaderdrive: margin(
        0.2556,
        ["stockanalysis-leaderdrive"],
        "2025",
        "Latest fiscal year on an aggregator, down from 28.7% in 2024.",
        "estimated",
    ),
    leadshine: margin(
        0.39,
        ["leadshine-2025-annual"],
        "2025",
        "2025 gross margin from the company's annual report release.",
    ),
    unitree: margin(
        0.6013,
        ["sse-unitree-pricing-2026"],
        "2025",
        "Gross margin of the core businesses in 2025, the prospectus figure as quoted in the exchange's IPO pricing news release; the prospectus itself is not cited.",
    ),
} as const;

export const BOM_COMPANIES: Company[] = [
    {
        id: "cmsemicon",
        name: "Cmsemicon",
        localName: "中微半导",
        hqCountry: "CN",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "SHA: 688380" },
        products: ["Motor-control microcontrollers", "Mixed-signal chips"],
        url: "https://app.dealroom.co/companies/cmsemicon",
        sources: ["dealroom-cmsemicon"],
    },
    {
        id: "gigadevice",
        name: "GigaDevice",
        localName: "兆易创新",
        hqCountry: "CN",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "SHA: 603986" },
        products: ["Microcontrollers", "Flash memory"],
        url: "https://www.futunn.com/en/stock/603986-SH/company-profile",
        sources: ["futunn-gigadevice"],
    },
    {
        id: "novosense",
        name: "NOVOSENSE",
        localName: "纳芯微",
        hqCountry: "CN",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "SHA: 688052" },
        products: ["CAN transceivers", "Sensor and power chips"],
        url: "https://www.novosns.com/en/",
        sources: ["stockanalysis-novosense"],
    },
    {
        id: "jiejie-micro",
        name: "JieJie Microelectronics",
        localName: "捷捷微电",
        hqCountry: "CN",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "SHE: 300623" },
        products: ["Power MOSFETs", "Thyristors"],
        url: "https://www.futunn.com/en/stock/300623-SZ/company",
        sources: ["futunn-jiejie"],
    },
    {
        id: "infineon",
        name: "Infineon",
        hqCountry: "DE",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "ETR: IFX" },
        products: ["Motor gate drivers", "Power semiconductors"],
        url: "https://stockanalysis.com/quote/etr/IFX/company/",
        sources: ["stockanalysis-infineon"],
    },
    {
        id: "ams-osram",
        name: "ams OSRAM",
        hqCountry: "AT",
        stages: ["electronics"],
        segment: "magnets-motors",
        ownership: { kind: "listed", ticker: "SWX: AMS" },
        products: ["Magnetic angle sensors", "LEDs"],
        url: "https://ams-osram.com/",
        sources: ["stockanalysis-ams-osram"],
    },
];
