import { type Currency, nativeText, toUsd } from "./money";
import type { CncSourceId } from "./sources";

// Demand for machine tools by year. No publisher counts CNC machines alone
// every year, so both series are all machine tools; over 90% of what Japan
// makes is CNC by value.

export interface DemandPoint {
    year: number;
    // Billions of the series' currency.
    value: number;
    sources: readonly CncSourceId[];
    // The months covered, when the year is not complete.
    months?: string;
    // Change on the same months a year earlier, when it is published.
    change?: number;
}

export interface DemandSeries {
    id: "japan" | "world";
    label: string;
    title: string;
    currency: Currency;
    note: string;
    points: readonly DemandPoint[];
}

const JAPAN: DemandSeries = {
    id: "japan",
    label: "Japan's makers",
    title: "Orders placed with Japan's makers, from customers worldwide",
    currency: "JPY",
    note: "Counted by JMTBA, the Japan Machine Tool Builders' Association. 2016 is worked out from the 2017 total and its growth.",
    points: [
        { year: 2014, value: 1509.4, sources: ["jmtba-stats-2019"] },
        { year: 2015, value: 1480.6, sources: ["jmtba-stats-2019"] },
        { year: 2016, value: 1250.4, sources: ["nikkan-2017"] },
        { year: 2017, value: 1645.5, sources: ["nikkan-2017"] },
        { year: 2018, value: 1815.8, sources: ["jmtba-notes-2023"] },
        { year: 2019, value: 1229.9, sources: ["jmtba-trends"] },
        { year: 2020, value: 901.8, sources: ["jmtba-trends"] },
        { year: 2021, value: 1541.4, sources: ["jmtba-notes-2022"] },
        { year: 2022, value: 1759.6, sources: ["jmtba-notes-2023"] },
        { year: 2023, value: 1486.5, sources: ["jmtba-notes-2024"] },
        { year: 2024, value: 1485.1, sources: ["freightwaves-2025"] },
        { year: 2025, value: 1604.3, sources: ["jmtba-notes-2026"] },
        {
            year: 2026,
            value: 2074,
            sources: ["newswitch-2026"],
            months: "January to November",
            change: 0.435,
        },
    ],
};

const WORLD: DemandSeries = {
    id: "world",
    label: "World",
    title: "Spending on machine tools worldwide",
    currency: "USD",
    note: "Gardner's yearly survey. It revises old years, and each bar is from the edition cited, so a change is given only between two years of one edition. 2014, 2017 and 2019 are worked out from the next year's change. We found no world total after 2023.",
    points: [
        { year: 2014, value: 89.7, sources: ["gardner-2016"] },
        { year: 2015, value: 79.1, sources: ["gardner-2016"] },
        { year: 2016, value: 79.9, sources: ["gardner-2017"] },
        { year: 2017, value: 87.7, sources: ["gardner-2019"] },
        { year: 2018, value: 91.9, sources: ["gardner-2019"] },
        { year: 2019, value: 83.6, sources: ["gardner-2021"] },
        { year: 2020, value: 70, sources: ["gardner-2022"] },
        { year: 2021, value: 80, sources: ["gardner-2022"] },
        { year: 2022, value: 83, sources: ["gardner-2024"] },
        { year: 2023, value: 79, sources: ["gardner-2024"] },
    ],
};

export const DEMAND = [JAPAN, WORLD] as const;

// Share of Japan's machine tool output by value that was CNC in 2024.
export const NC_SHARE: { value: number; sources: readonly CncSourceId[] } = {
    value: 0.935,
    sources: ["jmtba-nc-share"],
};

export const pointUsd = (s: DemandSeries, p: DemandPoint): number =>
    toUsd(p.value, s.currency);

const percent = (v: number) => `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}%`;

// "+8.0% on 2024", against the same months when the year is part-done.
export function changeText(s: DemandSeries, p: DemandPoint): string | null {
    if (p.change !== undefined)
        return `${percent(p.change)} on the same months of ${p.year - 1}`;
    const before = s.points.find((q) => q.year === p.year - 1);
    // Two editions of the world survey can disagree about the same year.
    const comparable =
        s.id === "japan" || before?.sources.some((id) => p.sources.includes(id));
    return before && comparable && !p.months
        ? `${percent(p.value / before.value - 1)} on ${before.year}`
        : null;
}

// The figure in the currency it was published in, when that is not dollars.
export const publishedText = (s: DemandSeries, p: DemandPoint): string | null =>
    s.currency === "USD" ? null : nativeText(p.value, s.currency);
