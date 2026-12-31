import type { DemandSource } from "./demand-sources";

// Monthly average LME cash price of cobalt, US$ per lb, as printed in each
// month's USGS Mineral Industry Survey (public domain). USGS stopped printing
// the price with the February 2026 report, which has tables only.

type MonthlyPrice = [month: string, usdPerLb: number, report: string];

const YEARS: Record<string, (number | null)[]> = {
    // The October 2021 report is not online.
    "2021": [
        null,
        null,
        null,
        22.22,
        20.07,
        20.02,
        23.39,
        23.46,
        23.36,
        null,
        27.17,
        31.26,
    ],
    "2022": [
        31.84, 32.34, 36.47, 36.99, 35.08, 32.58, 25.37, 22.27, 23.25, 23.25, 23.25,
        23.24,
    ],
    "2023": [
        22.06, 16.83, 15.23, 15.53, 15.07, 13.12, 14.85, 14.85, 14.85, 14.85, 14.86,
        13.67,
    ],
    "2024": [
        12.9, 12.72, 12.71, 12.59, 12.35, 12.05, 11.87, 11.35, 10.81, 10.88, 10.91,
        10.91,
    ],
    "2025": [
        10.72, 9.68, 13.98, 15.01, 14.97, 14.85, 14.81, 14.81, 15.04, 19.19, 21.72,
        23.31,
    ],
    "2026": [25.05],
};

// Months whose own report is not online, read from the next month's.
const READ_FROM: Record<string, string> = { "2025-06": "2025-07" };

const reportId = (month: string) => `usgs-mis-cobalt-${month}`;

export const COBALT_MONTHLY: MonthlyPrice[] = Object.entries(YEARS).flatMap(
    ([year, values]) =>
        values.flatMap((v, i): MonthlyPrice[] => {
            const month = `${year}-${String(i + 1).padStart(2, "0")}`;
            return v === null ? [] : [[month, v, reportId(READ_FROM[month] ?? month)]];
        }),
);

export const COBALT_MONTHLY_SOURCES: DemandSource[] = COBALT_MONTHLY.filter(
    ([month]) => !READ_FROM[month],
).map(([month]) => ({
    id: reportId(month),
    publisher: "USGS",
    title: `Mineral Industry Surveys: Cobalt, ${month}`,
    url: `https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/media/files/mis-${month.replace("-", "")}-cobal.pdf`,
    kind: "government",
    reuse: "open",
    accessed: "2026-12-31",
}));
