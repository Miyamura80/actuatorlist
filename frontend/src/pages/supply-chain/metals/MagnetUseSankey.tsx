import { useMemo } from "react";
import { formatValue, percent } from "../../../../../src/supply-chain/format";
import { MAGNET_APPLICATIONS, MAGNET_YEARS } from "../../../../../src/supply-chain/metals/demand";
import { MAGNET_TOTALS, type MagnetTotal, magnetUsd } from "../../../../../src/supply-chain/metals/demand-value";
import { type FlowLink, type FlowNode, ValueSankey } from "../../../components/flows/ValueSankey";
import { SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { Fold } from "../../../components/ui/Fold";
import { USE_COLOR } from "./market-colors";

// Where NdFeB magnets end up, one Sankey per year on one dollar scale, so the
// growth shows without switching.

const usd = (v: number) => formatValue(v, "USD");
const kt = (v: number) => formatValue(v, "t");
// Height follows the total, so a dollar is equally tall in every year. GAPS is
// the space ValueSankey puts between the uses.
const GAPS = 18 * (MAGNET_APPLICATIONS.length - 1);
const PX_PER_USD = 270 / Math.max(...MAGNET_TOTALS.map((t) => t.usd));
// The long name would run into the year's own label in the narrow 2020 chart.
const shortLabel = (label: string) => label.replace("Consumer electronics", "Electronics");
const yearLabel = (y: number) => (y === MAGNET_YEARS[0] ? String(y) : `${y} projected`);

function YearSankey({ total }: { total: MagnetTotal }) {
    const { year } = total;
    const nodes = useMemo<FlowNode[]>(() => [{ id: "all", label: String(year) }, ...MAGNET_APPLICATIONS.map((a) => ({ id: a.id, label: shortLabel(a.label), color: USE_COLOR[a.id] }))], [year]);
    const tonnes = useMemo(() => new Map(MAGNET_APPLICATIONS.map((a) => [a.id, a.tonnes[year].value])), [year]);
    const links = useMemo<FlowLink[]>(() => MAGNET_APPLICATIONS.map((a) => ({ source: "all", target: a.id, value: magnetUsd(a, year).value })), [year]);
    return (
        <ValueSankey
            nodes={nodes}
            links={links}
            label={yearLabel(year)}
            headline={`${usd(total.usd)} · ${kt(total.tonnes)}`}
            nodeValue={(id, v) => (id === "all" ? usd(total.usd) : `${usd(v)} · ${kt(tonnes.get(id) ?? 0)}`)}
            linkText={(_, target, v) => `${usd(v)} · ${percent(v / total.usd)} · ${kt(tonnes.get(target) ?? 0)}`}
            orientation="horizontal"
            height={Math.round(GAPS + total.usd * PX_PER_USD)}
        />
    );
}

export function MagnetUseSankey() {
    return (
        <>
            <div className="mm-years mt-flows">
                {MAGNET_TOTALS.map((t) => (
                    <YearSankey key={t.year} total={t} />
                ))}
            </div>
            <Fold title="Every figure" count={MAGNET_APPLICATIONS.length * MAGNET_YEARS.length}>
                <div className="mm-scroll">
                    <table className="mm-table">
                        <thead>
                            <tr>
                                <th scope="col">Use</th>
                                {MAGNET_YEARS.map((y) => (
                                    <th key={y} scope="col">
                                        {yearLabel(y)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {MAGNET_APPLICATIONS.map((a) => (
                                <tr key={a.id}>
                                    <th scope="row">{a.label}</th>
                                    {MAGNET_YEARS.map((y) => (
                                        <td key={y}>
                                            <b>{usd(magnetUsd(a, y).value)}</b> <SourcedValue value={a.tonnes[y]} />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Fold>
        </>
    );
}
