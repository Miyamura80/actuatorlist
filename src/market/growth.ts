import { HUMANOID_SHIPMENT_CHART } from "./charts";
import { FACTS } from "./facts";
import type { MarketSourceId } from "./sources";

// How fast humanoid shipments grow, only ever between two figures from one
// publisher that count the same thing over the same length of time.

export interface GrowthStep {
    id: string;
    publisher: string;
    // "H1 2025" (January to June) or "2026": both ends cover the same length of time.
    from: string;
    to: string;
    before: number;
    after: number;
    years: number;
    // How many times more over the whole step.
    times: number;
    // The same growth spread evenly over its years.
    timesPerYear: number;
    projected: boolean;
    sources: readonly MarketSourceId[];
}

const step = (
    s: Omit<GrowthStep, "id" | "times" | "timesPerYear"> & { key: string },
): GrowthStep => {
    const { key, ...rest } = s;
    const times = s.after / s.before;
    return {
        ...rest,
        id: `${key}-${s.from}-${s.to}`.toLowerCase().replaceAll(" ", "-"),
        times,
        timesPerYear: times ** (1 / s.years),
    };
};

const first = FACTS.humanoidsFirstHalf2025;
const second = FACTS.humanoidsFirstHalf2026;

// The latest counted year-on-year step: the same half of two years.
export const HUMANOID_YEAR_ON_YEAR = step({
    key: "sag",
    publisher: "Smart Analytics Global",
    from: "H1 2025",
    to: "H1 2026",
    before: first.value,
    after: second.value,
    years: 1,
    projected: false,
    sources: [...new Set([...first.sources, ...second.sources])],
});

const dogsBefore = FACTS.quadrupedsFirstHalf2025;
const dogsAfter = FACTS.quadrupedsFirstHalf2026;

// The same comparison for quadrupeds, from the same publisher.
export const QUADRUPED_YEAR_ON_YEAR = step({
    key: "sag-quadruped",
    publisher: "Smart Analytics Global",
    from: "H1 2025",
    to: "H1 2026",
    before: dogsBefore.value,
    after: dogsAfter.value,
    years: 1,
    projected: false,
    sources: [...new Set([...dogsBefore.sources, ...dogsAfter.sources])],
});

// Then each publisher's own neighbouring years, counted or forecast.
export const HUMANOID_GROWTH: readonly GrowthStep[] = [
    HUMANOID_YEAR_ON_YEAR,
    ...HUMANOID_SHIPMENT_CHART.series.flatMap((s) =>
        s.points.slice(1).flatMap((to, i) => {
            const from = s.points[i];
            return from
                ? [
                      step({
                          key: s.id,
                          publisher: s.label,
                          from: String(from.year),
                          to: String(to.year),
                          before: from.value,
                          after: to.value,
                          years: to.year - from.year,
                          projected: to.kind === "projection",
                          sources: s.sources,
                      }),
                  ]
                : [];
        }),
    ),
];

export const GROWTH_NOTE =
    "Growth is our arithmetic, only between two figures from one publisher. Projected growth is the average per year between its two forecasts.";

// Why one year can have several counts.
export const COUNTS_2025 =
    "Counts for 2025 differ by definition: Omdia has 13,318 shipped (about 15,000 in its December 2026 edition), IDC over 18,000 with wheeled ones, Counterpoint about 16,000 installed, and IFR almost 6,900 over 140 cm tall.";
