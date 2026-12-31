import type { Confidence } from "../../sourced";

// Links that touch Taiwanese companies: parts and cobots sold, who owns whom,
// and signed partnerships. Samples and reports the companies have not confirmed
// are `unconfirmed`. Structural copy of SupplyLink: importing it from ../../links would
// make an import cycle, since ../../links spreads this list.

interface TaiwanLink {
    from: string;
    to: string;
    what: string;
    sources: string[];
    confidence: Confidence;
    note?: string;
    kind?: "investment" | "partnership" | "unconfirmed";
}

export const TAIWAN_LINKS: TaiwanLink[] = [
    {
        from: "hiwin",
        to: "boston-dynamics",
        what: "Key components for its robots",
        sources: ["digitimes-hiwin-bd-2024", "bnext-hiwin-2025"],
        confidence: "reported",
        note: "HIWIN's chairman said at a 2024 forum that it has long supplied key components.",
    },
    {
        from: "main-drive",
        to: "tesla",
        what: "Strain wave gears and joint modules for Optimus",
        kind: "unconfirmed",
        sources: ["udn-mirle-optimus-2026", "cls-mirle-optimus-2026"],
        confidence: "estimated",
        note: "Press reports in June 2026 say Mirle's Taiwan plant has started shipping; Mirle declined to comment and Tesla has not confirmed.",
    },
    {
        from: "hota",
        to: "tesla",
        what: "Planetary reducer samples for Optimus",
        kind: "unconfirmed",
        sources: [
            "udn-hota-tesla-2025",
            "uanalyze-hota-2025",
            "statementdog-hota-2026",
        ],
        confidence: "estimated",
        note: "Samples. Hota's robot parts are still in customer validation, with volume shipments targeted for the second half of 2027.",
    },
    {
        from: "hota",
        to: "apptronik",
        what: "Reducer samples for the Apollo humanoid",
        kind: "unconfirmed",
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
        note: "TECO took about 0.5% of Hon Hai in return. Effective 25 September 2025.",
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
        what: "Equity stake",
        kind: "investment",
        sources: ["chinatimes-mirle-main-drive-2026", "aiwiki-mirle"],
        confidence: "reported",
        note: "21.8% in May 2026, reported to have risen since.",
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
