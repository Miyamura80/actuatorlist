import { useState } from "react";
import { useWidth } from "../../components/flows/use-width";
import { FundingTreemap, groupItems } from "../../components/treemap/FundingTreemap";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { MARKET_SPLITS, exactCount, formatCount } from "../../../../src/market";
import { Refs } from "./sources";
import { Switch } from "./Switch";
import "../startups.css";

// Pale fills from the startup treemaps, one per group in size order.
const FILLS = ["#8fb4ff", "#b9f2a1", "#ffc48a", "#d4b8ff", "#ffb3c7"];

export function Splits() {
    const [id, setId] = useState(MARKET_SPLITS[0]?.id ?? "");
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const split = MARKET_SPLITS.find((s) => s.id === id) ?? MARKET_SPLITS[0];
    if (!split) return null;
    const allOurs = split.tiles.every((t) => t.derived);
    const ours = split.tiles.filter((t) => t.derived);
    const total = split.tiles.reduce((s, t) => s + t.value, 0);
    const pct = (v: number) => `${((v / total) * 100).toFixed(v / total < 0.01 ? 1 : 0)}%`;
    const groups = groupItems(split.tiles, (t) => t.group, (t) => t.value);
    const color = (g: string) => FILLS[groups.findIndex((x) => x.key === g) % FILLS.length] as string;
    // A tall map on phones keeps the tile text readable.
    const size = width < 600 ? { W: 460, H: 560 } : { W: 1000, H: 440 };
    return (
        <section className="ma-section" aria-labelledby="ma-splits">
            <div className="ma-head">
                <h2 id="ma-splits">Where the demand sits</h2>
                <InfoTip label="About this split">{split.note}</InfoTip>
                {allOurs && <span className="mk-own">our estimate</span>}
            </div>
            <Switch
                label="Split"
                options={MARKET_SPLITS.map((s) => ({ id: s.id, label: s.tab }))}
                value={split.id}
                onChange={(next) => {
                    setId(next);
                    setFocus(null);
                }}
            />
            {groups.length < split.tiles.length && (
                <ul className="su-legend ma-legend" aria-label="Groups">
                    {groups.map((g) => (
                        <li key={g.key}>
                            <i className="su-swatch" style={{ background: color(g.key) }} />
                            <span className="su-legend-name">{g.key}</span>
                            <span className="su-fig">{pct(g.total)}</span>
                        </li>
                    ))}
                </ul>
            )}
            <div ref={ref}>
                <FundingTreemap
                    id={`market-${split.id}`}
                    caption={split.title}
                    items={split.tiles.map((t) => ({
                        id: t.id,
                        name: t.label,
                        value: t.value,
                        valueText: formatCount(t.value),
                        color: color(t.group),
                        group: t.group,
                        title: `${t.group === t.label ? "" : `${t.group}: `}${t.label}, ${formatCount(t.value)} ${split.unit} (${pct(t.value)})`,
                        logo: false,
                    }))}
                    turnLabels
                    {...size}
                    grouped={groups.length < split.tiles.length}
                    focus={focus}
                    setFocus={setFocus}
                />
            </div>
            <p className="ma-note">
                {!allOurs && (
                    <>
                        <span className="mk-own">our estimate</span> {ours.map((t) => t.label).join(", ")}.{" "}
                    </>
                )}
                Sources <Refs ids={split.sources} />
            </p>
            <Fold title="Every tile" count={split.tiles.length}>
                <div className="ma-table-wrap">
                    <table className="ma-table">
                        <thead>
                            <tr>
                                <th scope="col">Group</th>
                                <th scope="col">Tile</th>
                                <th scope="col">{split.unit === "joints" ? "Joints" : "Robots"}</th>
                                <th scope="col">Share</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...split.tiles].sort((a, b) => b.value - a.value).map((t) => (
                                <tr key={t.id}>
                                    <td className="ma-basis">{t.group}</td>
                                    <th scope="row">
                                        {t.label} {t.derived && !allOurs && <span className="mk-own">our estimate</span>}
                                    </th>
                                    <td>{exactCount(t.value)}</td>
                                    <td>{pct(t.value)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Fold>
        </section>
    );
}
