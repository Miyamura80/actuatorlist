import type { Confidence } from "../../sourced";

// Links that touch Taiwanese companies: parts and cobots sold, who owns whom,
// and signed partnerships. Reports the buyer has not confirmed are marked
// `estimated`. Structural copy of SupplyLink: importing it from ../../links would
// make an import cycle, since ../../links spreads this list.

interface TaiwanLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership";
}

export const TAIWAN_LINKS: TaiwanLink[] = [
    {
        from: "hiwin",
        to: "boston-dynamics",
        what: "Key components for its robots",
        sources: ["digitimes-hiwin-bd-2024", "bnext-hiwin-2025"],
        confidence: "reported",
        note: "HIWIN's chairman said so in 2024; the Taiwanese press names ball screws and bearings.",
    },
    {
        from: "main-drive",
        to: "tesla",
        what: "Strain wave gears and joint modules for Optimus",
        sources: ["udn-mirle-optimus-2026", "wccftech-optimus-taiwan-2026"],
        confidence: "estimated",
        note: "A June 2026 press report; Mirle declined to comment and Tesla has not confirmed.",
    },
    {
        from: "hota",
        to: "tesla",
        what: "Planetary reducer samples for Optimus",
        sources: ["udn-hota-tesla-2025", "uanalyze-hota-2025"],
        confidence: "estimated",
        note: "Samples reported in mid-2025; Hota's robot parts were still in validation in December 2026.",
    },
    {
        from: "hota",
        to: "apptronik",
        what: "Reducer samples for the Apollo humanoid",
        sources: ["uanalyze-hota-2025"],
        confidence: "estimated",
        note: "A sample order reported in 2025; no volume order was found.",
    },
    {
        from: "techman-robot",
        to: "quanta-computer",
        what: "Cobots for its automotive electronics plant in Germany",
        sources: ["udn-techman-quanta-germany-2026"],
        confidence: "reported",
    },
    {
        from: "techman-robot",
        to: "tung-pei-industrial",
        what: "Cobots for bearing packing",
        sources: ["techman-tpi-case"],
        confidence: "reported",
    },
    {
        from: "china-steel",
        to: "fukuta",
        what: "Thin electrical steel for its second robot dog",
        sources: ["technews-fukuta-dog-2026", "cnyes-csc-fukuta-lab-2024"],
        confidence: "reported",
        note: "They also run a joint motor laboratory.",
    },
    {
        from: "hon-hai",
        to: "teco",
        what: "10% stake through a share exchange",
        kind: "investment",
        sources: ["teco-foxconn-2025", "chinatimes-foxconn-teco-2025"],
        confidence: "reported",
        note: "Completed in September 2025; TECO took a small Hon Hai stake in return.",
    },
    {
        from: "quanta-computer",
        to: "techman-robot",
        what: "Parent group",
        kind: "investment",
        sources: ["udn-techman-quanta-listing-2025"],
        confidence: "reported",
        note: "Held through Quanta Storage. Techman listed in September 2025.",
    },
    {
        from: "mirle",
        to: "main-drive",
        what: "21.8% stake",
        kind: "investment",
        sources: ["chinatimes-mirle-main-drive-2026"],
        confidence: "reported",
        note: "As of May 2026, before Mirle joined a capital increase.",
    },
    {
        from: "hota",
        to: "main-drive",
        what: "Shareholder with a board seat",
        kind: "investment",
        sources: ["twincn-main-drive"],
        confidence: "reported",
        note: "The size of the stake is not confirmed.",
    },
    {
        from: "hiwin",
        to: "hiwin-mikrosystem",
        what: "Shareholder with a board seat",
        kind: "investment",
        sources: ["poorstock-mikrosystem", "udn-hiwin-joint-module-2026"],
        confidence: "reported",
        note: "The two build a humanoid joint module together.",
    },
    {
        from: "ntn",
        to: "tung-pei-industrial",
        what: "Main shareholder",
        kind: "investment",
        sources: ["taiwan-excellence-tpi", "pib-tpi"],
        confidence: "reported",
        note: "The size of the stake was not found.",
    },
    {
        from: "toyota-tsusho",
        to: "fukuta",
        what: "Equity stake",
        kind: "investment",
        sources: ["toyota-tsusho-fukuta-2019"],
        confidence: "reported",
        note: "Bought in 2019; the size is not public and later changes were not found.",
    },
    {
        from: "delta-electronics",
        to: "nsk",
        what: "Robot joint actuators",
        kind: "partnership",
        sources: ["nsk-delta-mou-2026", "delta-nsk-mou-2026"],
        confidence: "reported",
        note: "Memorandum of May 2026.",
    },
    {
        from: "hon-hai",
        to: "kawasaki-heavy",
        what: "Planned robot joint venture in Taiwan",
        kind: "partnership",
        sources: ["focus-foxconn-kawasaki-2026", "cna-foxconn-kawasaki-2026"],
        confidence: "reported",
        note: "Memorandum of December 2026: 51% Foxconn group, 49% Kawasaki. Not yet formed.",
    },
    {
        from: "turvo",
        to: "sinbon",
        what: "Robot reducer modules",
        kind: "partnership",
        sources: ["chinatimes-turvo-sinbon-2025", "udn-turvo-sinbon-2025"],
        confidence: "reported",
        note: "Alliance signed in November 2025.",
    },
    {
        from: "aichi-steel",
        to: "mirdc",
        what: "Injection-moulded light rare earth magnets",
        kind: "partnership",
        sources: ["yam-mirdc-aichi-2026"],
        confidence: "reported",
        note: "Memorandum of June 2026, for robot and drone motors.",
    },
];
