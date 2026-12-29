import { INSTALLS } from "./charts";
import { FACTS } from "./facts";
import type { MarketSourceId } from "./sources";

// The factory robot treemaps: IFR's 2025 count cut into parts that add up to it.

export interface SplitTile {
    id: string;
    label: string;
    group: string;
    value: number;
    // We subtracted published figures to get this tile.
    derived: boolean;
}

export interface MarketSplit {
    id: string;
    title: string;
    unit: string;
    note: string;
    sources: readonly MarketSourceId[];
    tiles: readonly SplitTile[];
}

const f = FACTS;
const tile = (
    id: string,
    label: string,
    group: string,
    value: number,
    derived = false,
): SplitTile => ({ id, label, group, value, derived });

export const MARKET_SPLITS: readonly MarketSplit[] = [
    {
        id: "regions",
        title: "Industrial robots installed in 2025, by region",
        unit: "robots",
        note: "IFR counts. Rest-of-region tiles are the region less the country shown; the last tile is the world less the three regions.",
        sources: ["ifr-industrial-2026"],
        tiles: [
            tile("china", "China", "Asia", f.china2025.value),
            tile(
                "asia-rest",
                "Rest of Asia",
                "Asia",
                f.asia2025.value - f.china2025.value,
                true,
            ),
            tile("europe", "Europe", "Europe", f.europe2025.value),
            tile("us", "United States", "Americas", f.us2025.value),
            tile(
                "americas-rest",
                "Rest of Americas",
                "Americas",
                f.americas2025.value - f.us2025.value,
                true,
            ),
            tile(
                "elsewhere",
                "Elsewhere",
                "Elsewhere",
                INSTALLS.now -
                    f.asia2025.value -
                    f.europe2025.value -
                    f.americas2025.value,
                true,
            ),
        ],
    },
    {
        id: "industries",
        title: "Industrial robots installed in 2025, by customer industry",
        unit: "robots",
        note: "IFR counts. The last tile is the world less the three industries named, some of it unspecified.",
        sources: ["insidedeeptech-ifr", "ifr-industrial-2026"],
        tiles: [
            tile("electronics", "Electronics", "Electronics", f.electronics2025.value),
            tile("automotive", "Automotive", "Automotive", f.automotive2025.value),
            tile("metal", "Metal and machinery", "Metal", f.metal2025.value),
            tile(
                "other",
                "All other industries",
                "Other",
                INSTALLS.now -
                    f.electronics2025.value -
                    f.automotive2025.value -
                    f.metal2025.value,
                true,
            ),
        ],
    },
];
