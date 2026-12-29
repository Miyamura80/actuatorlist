// Shared shape for the market pages (/market and the metals market page): one
// series per forecaster and scope, so two sources are never blended into one
// line. Source ids are keys of whichever registry backs the page.

// actual: counted or reported for a past period. estimate: a publisher's own
// sizing of a past or current year. projection: a forecast for a later year
// than the one it was published in.
export type MarketPointKind = "actual" | "estimate" | "projection";

export interface MarketPoint {
    year: number;
    value: number;
    // Published range or bear and bull cases, drawn as a shaded band.
    low?: number;
    high?: number;
    kind: MarketPointKind;
    note?: string;
}

export interface MarketSeries {
    id: string;
    label: string;
    sources: readonly string[];
    unit: string;
    // What the figure counts, shown beside the series.
    scope: string;
    // The part of the scope that the chart note does not already say, for the
    // chart's info popup. Empty when the note covers it; default is `scope`.
    brief?: string;
    // When the figures were published, "YYYY" or "YYYY-MM".
    published?: string;
    points: readonly MarketPoint[];
    // Computed by us from cited inputs: tagged "our estimate" on the chart.
    own?: true;
}
