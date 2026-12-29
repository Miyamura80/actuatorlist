import { useMemo, useState } from "react";
import { formatValue, percent } from "../../../../../src/supply-chain/format";
import { MAGNET_APPLICATIONS, MAGNET_YEARS, type MagnetYear } from "../../../../../src/supply-chain/metals/demand";
import { type FlowLink, type FlowNode, VERTICAL_BELOW, ValueSankey } from "../../../components/flows/ValueSankey";
import { useWidth } from "../../../components/flows/use-width";
import { USE_COLOR } from "./market-colors";
import { Segments } from "./Segments";

// NdFeB magnets by how they are made and where they end up, for 2020 and the
// two projected years.

const NODES: FlowNode[] = [
    { id: "ndfeb", label: "NdFeB magnets" },
    { id: "sintered", label: "Sintered" },
    { id: "bonded", label: "Bonded" },
    ...MAGNET_APPLICATIONS.map((a) => ({ id: a.id, label: a.label, color: USE_COLOR[a.id] })),
];

const totalOf = (year: MagnetYear, type?: string) =>
    MAGNET_APPLICATIONS.filter((a) => !type || a.type === type).reduce((t, a) => t + a.tonnes[year].value, 0);

// A phone has no room for the sintered and bonded column between the labels.
function links(year: MagnetYear, narrow: boolean): FlowLink[] {
    if (narrow) return MAGNET_APPLICATIONS.map((a) => ({ source: "ndfeb", target: a.id, value: a.tonnes[year].value }));
    return [
        ...["sintered", "bonded"].map((t) => ({ source: "ndfeb", target: t, value: totalOf(year, t) })),
        ...MAGNET_APPLICATIONS.map((a) => ({ source: a.type, target: a.id, value: a.tonnes[year].value })),
    ];
}

export function MagnetUseSankey() {
    const [year, setYear] = useState<MagnetYear>(2020);
    const { ref, width } = useWidth<HTMLDivElement>(1000);
    const narrow = width < VERTICAL_BELOW;
    const nodes = useMemo(() => (narrow ? NODES.filter((n) => n.id !== "sintered" && n.id !== "bonded") : NODES), [narrow]);
    const flows = useMemo(() => links(year, narrow), [year, narrow]);
    const total = totalOf(year);
    return (
        <div ref={ref}>
            <Segments
                label="Year"
                options={MAGNET_YEARS.map((y) => ({ id: y, label: y === 2020 ? "2020" : `${y} projected` }))}
                value={year}
                onChange={setYear}
            />
            <ValueSankey
                nodes={nodes}
                orientation="horizontal"
                links={flows}
                label={year === 2020 ? "NdFeB magnets in products sold, 2020" : `NdFeB magnets, ${year}, DOE high-growth case`}
                unit="t"
                nodeValue={(_, v) => `${formatValue(v, "t")} · ${percent(v / total)}`}
                height={400}
            />
        </div>
    );
}
