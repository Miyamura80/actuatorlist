import { type CSSProperties, useState } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { MAGNET_APPLICATIONS } from "../../../../../src/supply-chain/metals/demand";
import { MAGNET_TOTALS, type MagnetTotal, type Metric, magnetUsd } from "../../../../../src/supply-chain/metals/demand-value";
import { useWidth } from "../../../components/flows/use-width";
import { ProjectedTag } from "../../../components/market/Projected";
import { FundingTreemap } from "../../../components/treemap/FundingTreemap";
import { USE_COLOR } from "./market-colors";
import { both, isProjected, shortUse } from "./metric";

// NdFeB magnets by use, one treemap per year. Side follows the square root of
// the total, so equal area is equal weight, and equal money at the one price.
const side = (t: MagnetTotal) => Math.sqrt(t.tonnes);
const MAX = Math.max(...MAGNET_TOTALS.map(side));
const VARS = { "--all": MAGNET_TOTALS.reduce((s, t) => s + side(t), 0), "--max": MAX } as CSSProperties;
const PAST = MAGNET_TOTALS.filter((t) => !isProjected(t.year));
const LATER = MAGNET_TOTALS.filter((t) => isProjected(t.year));

// Names that fit a small tile; the key below spells them out.
const TILE: Record<string, string> = { wind: "Wind", ev: "EVs", electronics: "Tech", industrial: "Motors", "car-motors": "Cars", tools: "Tools", "bonded-uses": "Bonded" };

const pairOf = (metric: Metric, a: (typeof MAGNET_APPLICATIONS)[number], year: MagnetTotal["year"]) => both(metric, magnetUsd(a, year).value, a.tonnes[year].value);

export function MagnetYears({ metric }: { metric: Metric }) {
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    // Drawing units per map side: fewer on phones, so tile text stays legible.
    const narrow = width < 640;
    const box = narrow ? 300 : 460;
    const map = (t: MagnetTotal) => {
        const [first, second] = both(metric, t.usd, t.tonnes);
        return (
            <li key={t.year} style={{ "--side": side(t) } as CSSProperties}>
                <h4>{t.year}</h4>
                <p>
                    <b>{first}</b> <small>{second}</small>
                </p>
                <FundingTreemap
                    id={`magnets-${t.year}`}
                    caption={`NdFeB magnets by use, ${t.year}`}
                    items={MAGNET_APPLICATIONS.map((a) => {
                        const text = pairOf(metric, a, t.year);
                        return {
                            id: a.id,
                            // No name beats a cut-off one; the table below has it.
                            name: narrow && a.id === "industrial" ? "" : (TILE[a.id] ?? a.label),
                            value: a.tonnes[t.year].value,
                            valueText: text[0],
                            color: USE_COLOR[a.id] ?? "#9ba4a6",
                            group: a.id,
                            title: `${a.label}, ${t.year}: ${text.join(", ")}, ${percent(a.tonnes[t.year].value / t.tonnes)}`,
                            logo: false,
                        };
                    })}
                    turnLabels
                    projected={isProjected(t.year)}
                    W={(side(t) / MAX) * box}
                    H={(side(t) / MAX) * box}
                    grouped={false}
                    focus={focus}
                    setFocus={setFocus}
                />
            </li>
        );
    };
    return (
        <>
            <div className="mm-maps" ref={ref} style={VARS}>
                <ul>{PAST.map(map)}</ul>
                <div className="mm-later pj-zone">
                    <ProjectedTag />
                    <ul>{LATER.map(map)}</ul>
                </div>
            </div>
            <table className="mm-key">
                <thead>
                    <tr>
                        <th scope="col">Use</th>
                        {MAGNET_TOTALS.map((t) => (
                            <th key={t.year} scope="col">
                                {t.year} {isProjected(t.year) && <ProjectedTag />}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {MAGNET_APPLICATIONS.map((a) => (
                        <tr key={a.id} className={focus && focus !== a.id ? "is-dim" : undefined} style={{ "--hue": USE_COLOR[a.id] } as CSSProperties}>
                            <th scope="row">{shortUse(a.label)}</th>
                            {MAGNET_TOTALS.map((t) => (
                                <td key={t.year}>
                                    <i className={isProjected(t.year) ? "pj-fill is-projected" : "pj-fill"} />
                                    {pairOf(metric, a, t.year)[0]}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    );
}
