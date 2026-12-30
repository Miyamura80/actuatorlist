import { type ReactNode, useState } from "react";
import type { CategorySlug } from "../../../../../src/catalog";
import { yearFraction } from "../../../../../src/prices";
import { ActuatorLogo } from "../../../components/logos/ActuatorLogo";
import { type Change, NOW, ROWS, type Row, TYPES } from "./calc";
import { TYPE, monthYear, usd } from "./format";
import { ChangeTip, Delta, Shell, Spark, TorqueTip, swatch, useOpenActuator } from "./shared";

const FROM = Math.floor(Math.min(NOW, ...ROWS.flatMap((r) => (r.line[0] ? [yearFraction(r.line[0].date)] : []))));

// "moved" is the opening order: the largest change first, up or down.
type SortKey = "moved" | "name" | "price" | "year" | "all" | "torque";
type Filter = "all" | "up" | "down" | "same" | "none";

const perNm = (r: Row) => (r.torqueNm ? r.now.priceUsd / r.torqueNm : null);

const VALUE: Record<Exclude<SortKey, "name">, (r: Row) => number | null> = {
    moved: (r) => (r.all ? Math.abs(r.all.change) : null),
    price: (r) => r.now.priceUsd,
    year: (r) => r.year?.change ?? null,
    all: (r) => r.all?.change ?? null,
    torque: perNm,
};

// Rows without a value go last whichever way the column is sorted.
export function sortRows(rows: readonly Row[], key: SortKey, desc: boolean): Row[] {
    const sign = desc ? -1 : 1;
    return [...rows].sort((a, b) => {
        if (key === "name") return sign * a.name.localeCompare(b.name);
        const x = VALUE[key](a);
        const y = VALUE[key](b);
        if (x === null || y === null) return (x === null ? 1 : 0) - (y === null ? 1 : 0) || a.now.priceUsd - b.now.priceUsd;
        return sign * (x - y) || a.now.priceUsd - b.now.priceUsd;
    });
}

const kind = (r: Row): Exclude<Filter, "all"> => (!r.all ? "none" : r.all.change > 0 ? "up" : r.all.change < 0 ? "down" : "same");

const FILTERS: [Filter, string][] = [
    ["all", "All"],
    ["up", "Cost more"],
    ["down", "Cost less"],
    ["same", "Same price"],
    ["none", "Not comparable yet"],
];

function ChangeCell({ change, dated }: { change: Change | null; dated?: boolean }) {
    if (!change) return <span className="pv-nil">not yet</span>;
    return (
        <>
            <Delta change={change.change} />
            {dated && <small>since {monthYear(change.from.date)}</small>}
        </>
    );
}

// Design 2: one row per actuator, like a stock list.
export function PriceBoard({ menuOpen }: { menuOpen: boolean }) {
    const [id, setId] = useOpenActuator();
    const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "moved", desc: true });
    const [filter, setFilter] = useState<Filter>("all");
    const [type, setType] = useState<CategorySlug | "">("");
    const [find, setFind] = useState("");
    const q = find.trim().toLowerCase();
    const scope = ROWS.filter((r) => (!type || r.category === type) && (!q || `${r.name} ${TYPE[r.category].name}`.toLowerCase().includes(q)));
    const rows = sortRows(
        scope.filter((r) => filter === "all" || kind(r) === filter),
        sort.key,
        sort.desc,
    );
    const head = (key: SortKey, label: ReactNode, cls = "", tip?: ReactNode) => (
        <th scope="col" className={cls} aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : undefined}>
            <span>
                <button type="button" onClick={() => setSort({ key, desc: sort.key === key ? !sort.desc : key !== "name" && key !== "price" && key !== "torque" })}>
                    {label}
                    <i aria-hidden="true">{sort.key === key ? (sort.desc ? "↓" : "↑") : ""}</i>
                </button>
                {tip}
            </span>
        </th>
    );
    return (
        <Shell
            design={2}
            menuOpen={menuOpen}
            title="What actuators cost now, and what they cost before"
            openId={id}
            onClose={() => setId(null)}
            answer={null}
        >
            <div className="pv-bar">
                <div className="pv-counts" role="group" aria-label="Show">
                    {FILTERS.map(([f, label]) => (
                        <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                            <b>{f === "all" ? scope.length : scope.filter((r) => kind(r) === f).length}</b> {label}
                        </button>
                    ))}
                </div>
                <div className="pv-find">
                    <select aria-label="Actuator type" value={type} onChange={(e) => setType(e.target.value as CategorySlug | "")}>
                        <option value="">All types</option>
                        {TYPES.map((t) => (
                            <option key={t.category} value={t.category}>
                                {TYPE[t.category].name}
                            </option>
                        ))}
                    </select>
                    <input type="search" placeholder="Find an actuator" aria-label="Find an actuator" value={find} onChange={(e) => setFind(e.target.value)} />
                </div>
            </div>
            <table className="pv-board">
                <thead>
                    <tr>
                        {head("name", "Actuator", "is-name")}
                        {head("price", "Price now")}
                        <th scope="col" className="is-spark">
                            {FROM} to now
                        </th>
                        {head("year", "Past year", "is-year")}
                        {head("all", "Since first price", "", <ChangeTip />)}
                        {head("torque", "Per unit of torque", "is-torque", <TorqueTip />)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => {
                        const each = perNm(r);
                        return (
                            <tr key={r.id} style={swatch(r.category)} onClick={() => setId(r.id)}>
                                <th scope="row" className="is-name">
                                    <span>
                                        <ActuatorLogo id={r.id} size={24} />
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setId(r.id);
                                            }}
                                        >
                                            {r.name}
                                            <small className="pv-type">{TYPE[r.category].name}</small>
                                        </button>
                                    </span>
                                </th>
                                <td className="is-price">{usd(r.now.priceUsd)}</td>
                                <td className="is-spark">
                                    <Spark line={r.line} from={FROM} to={NOW} />
                                </td>
                                <td className="is-year">
                                    <ChangeCell change={r.year} />
                                </td>
                                <td>
                                    <ChangeCell change={r.all} dated />
                                </td>
                                <td className="is-torque">{each === null ? <span className="pv-nil">n/a</span> : `${usd(Number(each.toFixed(2)))}`}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {rows.length === 0 && <p className="pv-empty">No actuator matches.</p>}
        </Shell>
    );
}
