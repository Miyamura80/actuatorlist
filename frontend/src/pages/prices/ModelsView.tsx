import { type ReactNode, useState } from "react";
import type { CategorySlug } from "../../../../src/catalog";
import { type ModelRow, PRICES_NOW, type PriceChange, type TypeRow, dollars, monthYear, priceBoard, yearFraction } from "../../../../src/prices";
import { ActuatorLogo } from "../../components/logos/ActuatorLogo";
import { clickThrough, isPlainClick } from "../../lib/click";
import { pricesHref } from "./location";
import { ChangeTip, Delta, Spark, TorqueTip, swatch } from "./parts";

// "moved" is the opening order: the largest change first, up or down.
type SortKey = "moved" | "name" | "price" | "year" | "all" | "torque";

const perNm = (r: ModelRow) => (r.now.torqueNm ? r.now.priceUsd / r.now.torqueNm : null);

const VALUE: Record<Exclude<SortKey, "name">, (r: ModelRow) => number | null> = {
    moved: (r) => (r.all ? Math.abs(r.all.change) : null),
    price: (r) => r.now.priceUsd,
    year: (r) => r.year?.change ?? null,
    all: (r) => r.all?.change ?? null,
    torque: perNm,
};

// Columns that open with the largest value first.
const DESC_FIRST: readonly SortKey[] = ["moved", "year", "all"];

// Rows without a value go last whichever way the column is sorted.
export function sortRows(rows: readonly ModelRow[], key: SortKey, desc: boolean): ModelRow[] {
    const sign = desc ? -1 : 1;
    return [...rows].sort((a, b) => {
        if (key === "name") return sign * a.name.localeCompare(b.name);
        const x = VALUE[key](a);
        const y = VALUE[key](b);
        if (x === null || y === null) return Number(x === null) - Number(y === null) || a.now.priceUsd - b.now.priceUsd;
        return sign * (x - y) || a.now.priceUsd - b.now.priceUsd;
    });
}

function ChangeCell({ change, dated }: { change: PriceChange | null; dated?: boolean }) {
    if (!change) return <span className="pr-nil">not yet</span>;
    return (
        <>
            <Delta change={change.change} />
            {dated && <small>since {monthYear(change.from.date)}</small>}
        </>
    );
}

// Every model of one type with its price now and what it did; a row opens the
// model's history. When no model has a comparable older price the change
// columns are left out: the finding above the list already says so.
export function ModelsView({ type, onOpen }: { type: TypeRow; onOpen: (id: string) => void }) {
    const changes = type.rows.some((r) => r.all);
    // Driver boards and linear actuators have no torque.
    const perTorque = type.rows.some((r) => perNm(r) !== null);
    const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>(changes ? { key: "moved", desc: true } : { key: "price", desc: false });
    const rows = sortRows(type.rows, sort.key, sort.desc);
    // One calendar for every list, so sparklines compare between types too.
    const from = Math.floor(Math.min(PRICES_NOW, ...priceBoard().rows.flatMap((r) => (r.line[0] ? [yearFraction(r.line[0].date)] : []))));
    // Sorted by change, the models without one stand together under one label.
    const split = DESC_FIRST.includes(sort.key) ? rows.findIndex((r) => !r.all) : -1;
    const columns = (changes ? 6 : 3) + Number(perTorque);
    const head = (key: SortKey, label: ReactNode, cls = "", tip?: ReactNode) => (
        <th scope="col" className={cls} aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : undefined}>
            <span>
                <button type="button" onClick={() => setSort({ key, desc: sort.key === key ? !sort.desc : DESC_FIRST.includes(key) })}>
                    {label}
                    <i aria-hidden="true">{sort.key === key ? (sort.desc ? "↓" : "↑") : ""}</i>
                </button>
                {tip}
            </span>
        </th>
    );
    const row = (r: ModelRow) => {
        const each = perNm(r);
        return (
            <tr key={r.id} className="pr-model" onClick={clickThrough}>
                <th scope="row" className="is-name">
                    <span>
                        <ActuatorLogo id={r.id} size={24} />
                        <a
                            href={pricesHref(type.category, r.id)}
                            data-panel-link=""
                            data-model={r.id}
                            aria-haspopup="dialog"
                            onClick={(e) => {
                                if (!isPlainClick(e)) return;
                                e.preventDefault();
                                onOpen(r.id);
                            }}
                        >
                            {r.name}
                        </a>
                    </span>
                </th>
                <td className="is-price">{dollars(r.now.priceUsd)}</td>
                {changes && (
                    <>
                        <td className="is-spark">
                            <Spark line={r.line} from={from} to={PRICES_NOW} />
                        </td>
                        <td className="is-year">
                            <ChangeCell change={r.year} />
                        </td>
                        <td>
                            <ChangeCell change={r.all} dated />
                        </td>
                    </>
                )}
                {perTorque && <td className="is-torque">{each === null ? <span className="pr-nil">n/a</span> : dollars(Number(each.toFixed(2)))}</td>}
                <td className="is-go" aria-hidden="true">
                    <svg viewBox="0 0 12 12" width="12" height="12">
                        <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                </td>
            </tr>
        );
    };
    return (
        <table className={`pr-board${changes ? " has-changes" : ""}`} style={swatch(type.category)}>
            <thead>
                <tr>
                    {head("name", "Model", "is-name")}
                    {head("price", "Price now")}
                    {changes && (
                        <>
                            <th scope="col" className="is-spark">
                                {from} to now
                            </th>
                            {head("year", "Past year", "is-year")}
                            {head("all", "Since first price", "", <ChangeTip />)}
                        </>
                    )}
                        {perTorque && head("torque", "Per unit of torque", "is-torque", <TorqueTip />)}
                    <td className="is-go" />
                </tr>
            </thead>
            <tbody>{(split < 0 ? rows : rows.slice(0, split)).map(row)}</tbody>
            {split >= 0 && (
                <tbody className="is-early">
                    <tr>
                        <th scope="rowgroup" colSpan={columns}>
                            No comparable older price yet
                        </th>
                    </tr>
                    {rows.slice(split).map(row)}
                </tbody>
            )}
        </table>
    );
}

export const typeRowOf = (category: CategorySlug): TypeRow | undefined => priceBoard().types.find((t) => t.category === category);
