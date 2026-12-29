import { INSTALLS } from "./charts";
import { FACTS } from "./facts";
import {
    FLOW_VIEWS,
    type FlowView,
    JOINT_SHORT,
    jointFlows,
    robotLabel,
} from "./flows";
import type { MarketSourceId } from "./sources";

// The /market treemaps: one total cut into parts that add up to it.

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
    tab: string;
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

const today = FLOW_VIEWS[0] as FlowView;

export const MARKET_SPLITS: readonly MarketSplit[] = [
    {
        id: "joints",
        tab: "Joints by robot",
        title: "Robot joints shipped in 2025, by robot and drive",
        unit: "joints",
        note: "Our estimate, the same numbers as the flow chart above.",
        sources: [...new Set(today.inputs.flatMap((i) => i.sources))],
        tiles: jointFlows(today).map((x) =>
            tile(
                `${x.robot}-${x.joint}`,
                JOINT_SHORT[x.joint],
                robotLabel(x.robot),
                x.joints,
                true,
            ),
        ),
    },
    {
        id: "regions",
        tab: "Factory robots by region",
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
        tab: "Factory robots by industry",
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
