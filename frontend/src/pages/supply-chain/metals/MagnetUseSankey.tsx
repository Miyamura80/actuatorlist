import { useMemo } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { MAGNET_APPLICATIONS, MAGNET_YEARS } from "../../../../../src/supply-chain/metals/demand";
import { MAGNET_TOTALS, type MagnetTotal, type Metric, magnetUsd } from "../../../../../src/supply-chain/metals/demand-value";
import { type FlowLink, type FlowNode, ValueSankey } from "../../../components/flows/ValueSankey";
import { ProjectedTag } from "../../../components/market/Projected";
import { SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { Fold } from "../../../components/ui/Fold";
import { USE_COLOR } from "./market-colors";
import { amountText, both, isProjected, shortUse } from "./metric";

// Where NdFeB magnets end up, one Sankey per year on one dollar scale, so the
// growth shows without switching.

// Height follows the total, so a dollar is equally tall in every year. GAPS is
// the space ValueSankey puts between the uses.
const GAPS = 18 * (MAGNET_APPLICATIONS.length - 1);
const PX_PER_USD = 270 / Math.max(...MAGNET_TOTALS.map((t) => t.usd));

function YearSankey({ total, metric }: { total: MagnetTotal; metric: Metric }) {
    const { year } = total;
    const nodes = useMemo<FlowNode[]>(() => [{ id: "all", label: String(year) }, ...MAGNET_APPLICATIONS.map((a) => ({ id: a.id, label: shortUse(a.label), color: USE_COLOR[a.id] }))], [year]);
    const pairs = useMemo(() => new Map(MAGNET_APPLICATIONS.map((a) => [a.id, both(metric, magnetUsd(a, year).value, a.tonnes[year].value)])), [metric, year]);
    // One price for every use, so tonnes and dollars draw the same bands.
    const links = useMemo<FlowLink[]>(() => MAGNET_APPLICATIONS.map((a) => ({ source: "all", target: a.id, value: a.tonnes[year].value })), [year]);
    const all = both(metric, total.usd, total.tonnes);
    return (
        <ValueSankey
            nodes={nodes}
            links={links}
            unit={metric === "usd" ? "USD" : "t"}
            format={(v) => amountText(metric, metric === "usd" ? (v / total.tonnes) * total.usd : v)}
            label={String(year)}
            caption={isProjected(year) ? `${year}, projected` : undefined}
            headline={all[0]}
            nodeValue={(id) => (id === "all" ? all[0] : (pairs.get(id)?.[0] ?? ""))}
            linkText={(_, target, v) => [pairs.get(target)?.[0], percent(v / total.tonnes), pairs.get(target)?.[1]].join(" · ")}
            keepOrder
            orientation="horizontal"
            height={Math.round(GAPS + total.usd * PX_PER_USD)}
        />
    );
}

export function MagnetUseSankey({ metric }: { metric: Metric }) {
    return (
        <>
            <div className="mm-years mt-flows">
                {MAGNET_TOTALS.filter((t) => !isProjected(t.year)).map((t) => (
                    <YearSankey key={t.year} total={t} metric={metric} />
                ))}
                <div className="mm-later pj-zone">
                    <ProjectedTag />
                    {MAGNET_TOTALS.filter((t) => isProjected(t.year)).map((t) => (
                        <YearSankey key={t.year} total={t} metric={metric} />
                    ))}
                </div>
            </div>
            <Fold title="Every figure" count={MAGNET_APPLICATIONS.length * MAGNET_YEARS.length}>
                <div className="mm-scroll">
                    <table className="mm-table">
                        <thead>
                            <tr>
                                <th scope="col">Use</th>
                                {MAGNET_YEARS.map((y) => (
                                    <th key={y} scope="col">
                                        {y} {isProjected(y) && <ProjectedTag />}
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
                                            <b>{amountText("usd", magnetUsd(a, y).value)}</b> <SourcedValue value={a.tonnes[y]} />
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
