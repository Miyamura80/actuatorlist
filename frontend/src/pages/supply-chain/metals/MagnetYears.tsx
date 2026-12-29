import { type CSSProperties, useState } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { MAGNET_APPLICATIONS } from "../../../../../src/supply-chain/metals/demand";
import { MAGNET_TOTALS, type Metric, magnetUsd } from "../../../../../src/supply-chain/metals/demand-value";
import { useWidth } from "../../../components/flows/use-width";
import { FundingTreemap } from "../../../components/treemap/FundingTreemap";
import { USE_COLOR } from "./market-colors";
import { both, shortUse, yearLabel } from "./metric";

// NdFeB magnets by use, one treemap per year. Side follows the square root of
// the total, so equal area is equal weight, and equal money at the one price.
const SIDES = MAGNET_TOTALS.map((t) => Math.sqrt(t.tonnes));
const MAX = Math.max(...SIDES);
const vars = Object.fromEntries([
    ["--all", SIDES.reduce((s, x) => s + x, 0)],
    // Phones put the first two years in one row and the last below them.
    ["--pair", Math.max(MAX, (SIDES[0] ?? 0) + (SIDES[1] ?? 0))],
]) as CSSProperties;

// Names that fit a small tile; the key below spells them out.
const TILE: Record<string, string> = { offshore: "Wind", wind: "Wind", ev: "EVs", electronics: "Devices", industrial: "Industry", "car-motors": "Cars", tools: "Tools", "bonded-uses": "Bonded" };

const pairOf = (metric: Metric, a: (typeof MAGNET_APPLICATIONS)[number], year: (typeof MAGNET_TOTALS)[number]["year"]) => both(metric, magnetUsd(a, year).value, a.tonnes[year].value);

export function MagnetYears({ metric }: { metric: Metric }) {
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLUListElement>(1000);
    // Drawing units per map side: fewer on phones, so tile text stays legible.
    const box = width < 640 ? 300 : 460;
    return (
        <>
            <ul className="mm-maps" ref={ref} style={vars}>
                {MAGNET_TOTALS.map((t, i) => {
                    const side = SIDES[i] ?? 0;
                    const [first, second] = both(metric, t.usd, t.tonnes);
                    return (
                        <li key={t.year} style={{ "--side": side } as CSSProperties}>
                            <p>
                                {yearLabel(t.year)} <b>{first}</b> <small>{second}</small>
                            </p>
                            <FundingTreemap
                                id={`magnets-${t.year}`}
                                caption={`NdFeB magnets by use, ${yearLabel(t.year)}`}
                                items={MAGNET_APPLICATIONS.map((a) => {
                                    const text = pairOf(metric, a, t.year);
                                    return {
                                        id: a.id,
                                        name: TILE[a.id] ?? a.label,
                                        value: a.tonnes[t.year].value,
                                        valueText: text[0],
                                        color: USE_COLOR[a.id] ?? "#9ba4a6",
                                        group: a.id,
                                        title: `${a.label}, ${yearLabel(t.year)}: ${text.join(", ")}, ${percent(a.tonnes[t.year].value / t.tonnes)}`,
                                        logo: false,
                                    };
                                })}
                                turnLabels
                                W={(side / MAX) * box}
                                H={(side / MAX) * box}
                                grouped={false}
                                focus={focus}
                                setFocus={setFocus}
                            />
                        </li>
                    );
                })}
            </ul>
            <ul className="mm-key">
                {MAGNET_APPLICATIONS.map((a) => (
                    <li key={a.id} className={focus && focus !== a.id ? "is-dim" : undefined}>
                        <i style={{ background: USE_COLOR[a.id] }} />
                        <b>{shortUse(a.label)}</b>
                        <span>{MAGNET_TOTALS.map((t) => pairOf(metric, a, t.year)[0]).join(" → ")}</span>
                    </li>
                ))}
            </ul>
        </>
    );
}
