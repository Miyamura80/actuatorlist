import { useState } from "react";
import { useWidth } from "../../components/flows/use-width";
import { FundingTreemap, groupItems } from "../../components/treemap/FundingTreemap";
import { Fold } from "../../components/ui/Fold";
import { MARKET_SPLITS, type MarketSplit, exactCount, formatCount } from "../../../../src/market";
import { Refs } from "./sources";
import "../startups.css";

// Pale fills from the startup treemaps, one per group in size order.
const FILLS = ["#8fb4ff", "#b9f2a1", "#ffc48a", "#d4b8ff", "#ffb3c7"];

// Where 2025's factory robots went: a side note to the estimates, so folded.
export function Splits() {
    return (
        <Fold title="Factory robots in 2025, by region and industry" className="ma-splits">
            {MARKET_SPLITS.map((s) => (
                <Split key={s.id} split={s} />
            ))}
        </Fold>
    );
}

function Split({ split }: { split: MarketSplit }) {
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const ours = split.tiles.filter((t) => t.derived);
    const total = split.tiles.reduce((s, t) => s + t.value, 0);
    const pct = (v: number) => `${((v / total) * 100).toFixed(v / total < 0.01 ? 1 : 0)}%`;
    const groups = groupItems(split.tiles, (t) => t.group, (t) => t.value);
    const color = (g: string) => FILLS[groups.findIndex((x) => x.key === g) % FILLS.length] as string;
    // A tall map on phones keeps the tile text readable.
    const size = width < 600 ? { W: 460, H: 560 } : { W: 1000, H: 380 };
    return (
        <div ref={ref} className="ma-split">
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
                    title: `${t.group === t.label ? "" : `${t.group}: `}${t.label}, ${exactCount(t.value)} ${split.unit} (${pct(t.value)})`,
                    logo: false,
                }))}
                turnLabels
                {...size}
                grouped={groups.length < split.tiles.length}
                focus={focus}
                setFocus={setFocus}
            />
            <p className="ma-note">
                {split.note} <span className="mk-own">our estimate</span> {ours.map((t) => t.label).join(", ")}. Sources <Refs ids={split.sources} />
            </p>
            <div className="ma-table-wrap">
                <table className="ma-table">
                    <thead>
                        <tr>
                            <th scope="col">Part</th>
                            <th scope="col">Robots</th>
                            <th scope="col">Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        {[...split.tiles].sort((a, b) => b.value - a.value).map((t) => (
                            <tr key={t.id}>
                                <th scope="row">{t.label}</th>
                                <td>{exactCount(t.value)}</td>
                                <td>{pct(t.value)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
