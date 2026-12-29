import { useState } from "react";
import { formatSourced, formatValue } from "../../../../../src/supply-chain/format";
import { METAL_TONNES_2024, METAL_VALUE_2024, type TreemapSlice, VALUE_BASIS, magnetMetalValue2024, roundUsd } from "../../../../../src/supply-chain/metals/demand";
import { METAL_USD, type Metric, ND_USE_VALUE } from "../../../../../src/supply-chain/metals/demand-value";
import type { Sourced } from "../../../../../src/supply-chain/sourced";
import { useWidth } from "../../../components/flows/use-width";
import { SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { FundingTreemap } from "../../../components/treemap/FundingTreemap";
import { InfoTip } from "../../../components/ui/InfoTip";
import { USE_COLOR } from "./market-colors";
import { amountText } from "./metric";
import { Segments } from "./Segments";

const robots = ND_USE_VALUE.filter((s) => s.robots);
const robotShare = robots.reduce((t, s) => t + s.share, 0);
const robotValue = roundUsd(robotShare * (METAL_USD.ndpr?.value ?? 0));
const shareOf = (s: TreemapSlice): string => ("share" in s ? ` · ${formatValue(s.share as number, "fraction")}` : "");

const ND_ABOUT =
    "The Nd and Pr sold in 2024, divided by published neodymium shares. Those shares cover all demand from 2020 to 2050, projections included, so they are not a 2024 split. The robot total adds industrial and service robots.";
const ND_PR_TONNES = METAL_TONNES_2024.ndpr?.value ?? 0;

interface TreemapView {
    caption: string;
    rest: string;
    about: string;
    slices: readonly TreemapSlice[];
}

const usdText = (v: number) => amountText("usd", v);
const tonnes = (id: string) => METAL_TONNES_2024[id] as Sourced<number>;

const MAPS: Record<"value" | "neodymium", { label: string } & Record<Metric, TreemapView>> = {
    value: {
        label: "By metal",
        usd: {
            caption: "What a year of each metal is worth, 2024, our estimate at USGS prices",
            rest: `Four magnet rare earths ${usdText(magnetMetalValue2024())}, cobalt ${usdText(METAL_USD.co?.value ?? 0)}. Not the IEA's price basis, so not comparable with its $6.4B.`,
            about: `Tonnes sold in 2024 times the average 2024 price. The list below cites both inputs. ${VALUE_BASIS}`,
            slices: METAL_VALUE_2024,
        },
        t: {
            caption: "Metal sold in 2024, element content",
            rest: "Cobalt outweighs the four magnet rare earths by more than two to one, for less money.",
            about: "Tonnes sold worldwide in 2024. Samarium is left out: no open source gives its tonnes.",
            slices: METAL_VALUE_2024.map((s) => ({ ...s, value: tonnes(s.id) })),
        },
    },
    neodymium: {
        label: "Neodymium by use",
        usd: {
            caption: "Nd and Pr sold in 2024, by use, our estimate",
            rest: `Robots take ${usdText(robotValue)}, ${formatValue(robotShare, "fraction")}, our estimate`,
            about: ND_ABOUT,
            slices: ND_USE_VALUE,
        },
        t: {
            caption: "Nd and Pr sold in 2024, by use, our estimate",
            rest: `Robots take ${amountText("t", robotShare * ND_PR_TONNES)}, ${formatValue(robotShare, "fraction")}, our estimate`,
            about: ND_ABOUT,
            slices: ND_USE_VALUE.map((s) => ({
                ...s,
                value: { ...s.value, value: s.share * ND_PR_TONNES, unit: "t", asOf: "2024", note: `Our estimate: ${formatValue(s.share, "fraction")} of ${amountText("t", ND_PR_TONNES)}.` },
            })),
        },
    },
};
type MapId = keyof typeof MAPS;

function Readout({ slice, rest }: { slice: TreemapSlice | undefined; rest: string }) {
    return (
        <p className="mm-readout" aria-live="polite">
            {slice ? (
                <>
                    <b>{slice.label}</b> {formatSourced(slice.value)}
                    {shareOf(slice)} <span>{slice.value.note}</span>
                </>
            ) : (
                rest
            )}
        </p>
    );
}

export const ROBOT_HEADLINE = `robots take ${formatValue(robotShare, "fraction")} of neodymium`;

export function MarketTreemap({ metric }: { metric: Metric }) {
    const [id, setId] = useState<MapId>("value");
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const narrow = width < 600;
    const map = MAPS[id][metric];
    return (
        <div ref={ref}>
            <div className="mm-head">
            <Segments
                label="Treemap"
                options={(Object.keys(MAPS) as MapId[]).map((k) => ({ id: k, label: MAPS[k].label }))}
                value={id}
                onChange={(k) => {
                    setId(k);
                    setFocus(null);
                }}
            />
            <InfoTip label="About this treemap">{map.about}</InfoTip>
            </div>
            <FundingTreemap
                key={metric}
                id={`metal-${id}`}
                caption={map.caption}
                items={map.slices.map((s) => ({
                    id: s.id,
                    name: s.short ?? s.label,
                    value: s.value.value,
                    valueText: formatSourced(s.value),
                    color: USE_COLOR[s.id] ?? "#9ba4a6",
                    group: s.id,
                    title: `${s.label}: ${formatSourced(s.value)}. ${s.value.note ?? ""}`,
                    logo: false,
                }))}
                W={narrow ? 560 : 1400}
                H={narrow ? 620 : 540}
                grouped={false}
                focus={focus}
                setFocus={setFocus}
            />
            <Readout slice={map.slices.find((s) => s.id === focus)} rest={map.rest} />
                <ul className="mm-figures">
                    {map.slices.map((s) => (
                        <li key={s.id}>
                            <span>{s.label}</span>
                            <SourcedValue value={s.value} />
                            <small>{s.value.note}</small>
                        </li>
                    ))}
                </ul>
        </div>
    );
}
