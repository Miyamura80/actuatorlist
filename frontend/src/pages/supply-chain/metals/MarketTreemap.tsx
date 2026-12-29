import { useState } from "react";
import { formatSourced, formatValue } from "../../../../../src/supply-chain/format";
import { METAL_VALUE_2024, VALUE_BASIS, type TreemapSlice, magnetMetalValue2024, roundUsd } from "../../../../../src/supply-chain/metals/demand";
import { METAL_USD, ND_USE_VALUE } from "../../../../../src/supply-chain/metals/demand-value";
import { useWidth } from "../../../components/flows/use-width";
import { SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { FundingTreemap } from "../../../components/treemap/FundingTreemap";
import { Fold } from "../../../components/ui/Fold";
import { InfoTip } from "../../../components/ui/InfoTip";
import { USE_COLOR } from "./market-colors";
import { Segments } from "./Segments";

const robots = ND_USE_VALUE.filter((s) => s.robots);
const robotShare = robots.reduce((t, s) => t + s.share, 0);
const robotValue = roundUsd(robotShare * (METAL_USD.ndpr?.value ?? 0));
const shareOf = (s: TreemapSlice): string => ("share" in s ? ` · ${formatValue(s.share as number, "fraction")}` : "");

const COBALT_VALUE = METAL_VALUE_2024.find((s) => s.id === "co")?.value.value ?? 0;

const MAPS = {
    value: {
        label: "By metal",
        caption: "What a year of each metal is worth, 2024, our estimate at USGS prices",
        rest: `Four magnet rare earths ${formatValue(magnetMetalValue2024(), "USD")}, cobalt ${formatValue(COBALT_VALUE, "USD")}. Not the IEA's price basis, so not comparable with its $6.4B.`,
        about: `Tonnes sold in 2024 times the average 2024 price. The arithmetic below cites both inputs. ${VALUE_BASIS}`,
        slices: METAL_VALUE_2024,
    },
    neodymium: {
        label: "Neodymium by use",
        caption: "Nd and Pr sold in 2024, by use, our estimate",
        rest: `Robots take ${formatValue(robotValue, "USD")}, ${formatValue(robotShare, "fraction")}, our estimate`,
        about: "The $5.53B of Nd and Pr sold in 2024, divided by published neodymium shares. Those shares cover all demand from 2020 to 2050, projections included, so they are not a 2024 split. The robot total adds industrial and service robots.",
        slices: ND_USE_VALUE,
    },
} as const;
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

export function MarketTreemap() {
    const [id, setId] = useState<MapId>("value");
    const [focus, setFocus] = useState<string | null>(null);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const narrow = width < 600;
    const map = MAPS[id];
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
            <Fold title="The arithmetic" count={map.slices.length}>
                <ul className="mm-figures">
                    {map.slices.map((s) => (
                        <li key={s.id}>
                            <span>{s.label}</span>
                            <SourcedValue value={s.value} />
                            <small>{s.value.note}</small>
                        </li>
                    ))}
                </ul>
            </Fold>
        </div>
    );
}
