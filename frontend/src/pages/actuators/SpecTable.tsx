import { memo, type ReactNode, useMemo, useState } from "react";
import { ActuatorThumb } from "../../components/ActuatorThumb";
import { CompanyLogo } from "../../components/CompanyLogo";
import { CountryFlag } from "../../components/CountryFlag";
import { isPlaceholder } from "../../../../src/catalog/evidence";
import { makerOf } from "../../../../src/brands";
import { COLUMN_MAP, type ColumnDef, tierOf } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import { robotsUsingActuator } from "../../lib/robots";
import { type Actuator, CATEGORY_MAP, type SortDir } from "../../types";
import type { CatalogSort } from "./catalog-state";
import { backdrivable, buses, CONTROL_MODES, modeLetters } from "./facets";
import { PartLink } from "./PartLink";
import { Tier } from "../../components/ui/Tier";
import "../../components/ui/spec-table.css";

// A column that is not a plain figure. Null means not published.
interface TextColumn {
    key: string;
    label: string;
    unit?: string;
    sortable?: boolean;
    align?: "left";
    cell: (a: Actuator) => ReactNode;
}

const yesNo = (v: boolean | null) =>
    v == null ? null : <><span aria-hidden="true">{v ? "✓" : "✕"}</span><span className="sr-only">{v ? "Yes" : "No"}</span></>;
const clipped = (text: string | null) => (text ? <span className="ac-clip" title={text}>{text}</span> : null);

const fig = (key: string): ColumnDef => COLUMN_MAP[key];
type Column = ColumnDef | TextColumn;
const TABLE: Column[] = [
    fig("peak_torque_nm"),
    fig("rated_torque_nm"),
    fig("max_speed_rpm"),
    fig("weight_g"),
    fig("price_usd"),
    fig("torque_density_nm_per_kg"),
    fig("price_per_nm"),
    // Matched exactly when choosing a part, so never rounded to a level.
    { key: "gear_ratio", label: "Gear ratio", cell: (a) => a.gear_ratio },
    { key: "voltage_v", label: "Voltage", unit: "V", cell: (a) => (a.voltage_v == null ? null : String(a.voltage_v).replace(/ ?V(DC)?$/i, "")) },
    fig("peak_current_a"),
    fig("power_w"),
    fig("backlash_arcmin"),
    { key: "integrated_driver", label: "Driver built in", sortable: true, cell: (a) => yesNo(a.integrated_driver) },
    { key: "backdrivable", label: "Backdrivable", sortable: true, cell: (a) => yesNo(backdrivable(a)) },
    { key: "comm", label: "Bus", align: "left", cell: (a) => buses(a).join(", ") || null },
    { key: "control_modes", label: "Control", align: "left", cell: letters },
    { key: "encoder", label: "Encoder", align: "left", cell: (a) => clipped(isPlaceholder(a, "encoder") ? null : a.encoder) },
    { key: "robots", label: "Used in", align: "left", cell: usedIn },
];
// With only linear actuators left, force and stroke take the place of torque.
const TURNING = new Set(["peak_torque_nm", "rated_torque_nm", "max_speed_rpm", "torque_density_nm_per_kg", "price_per_nm", "backlash_arcmin"]);
const LINEAR_TABLE: Column[] = [
    ...["peak_force_n", "rated_force_n", "stroke_mm", "max_speed_mm_s", "weight_g", "price_usd", "force_density_n_per_kg"].map(fig),
    ...TABLE.filter((c) => !TURNING.has(c.key) && c.key !== "weight_g" && c.key !== "price_usd"),
];
const columnsFor = (linear: boolean) => (linear ? LINEAR_TABLE : TABLE);
export const hasColumn = (key: string, linear: boolean) => columnsFor(linear).some((c) => c.key === key);
const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ") || undefined;
const isFigure = (c: Column): c is ColumnDef => "display" in c;
const firstDir = (c: Column): SortDir => (isFigure(c) && !c.higherIsBetter ? "asc" : "desc");

function letters(a: Actuator): ReactNode {
    const modes = modeLetters(a);
    if (!modes.length) return null;
    return (
        <span className="ac-letters">
            {modes.map((l) => <b key={l} title={CONTROL_MODES[l]}><span aria-hidden="true">{l}</span><span className="sr-only">{CONTROL_MODES[l]} </span></b>)}
        </span>
    );
}

const USED_IN = new Map(ACTUATORS.map((a) => [a.id, robotsUsingActuator(a.id)]));
function usedIn(a: Actuator): ReactNode {
    const robots = USED_IN.get(a.id);
    if (!robots?.length) return null;
    return (
        <span className="ac-robots">
            {robots.map((r) => (
                <a key={r.id} href={`/robots#${encodeURIComponent(r.id)}`} title={r.name} aria-label={r.name}>
                    {r.image_url ? <img src={r.image_url} alt="" loading="lazy" decoding="async" /> : r.name}
                </a>
            ))}
        </span>
    );
}

interface Props {
    rows: Actuator[];
    // Show force and stroke in place of torque.
    linear: boolean;
    line: Actuator[];
    // The two figures the chart plots, tinted here.
    plotted: string[];
    raw: boolean;
    sort: CatalogSort | null;
    onSort: (sort: CatalogSort | null) => void;
    hot: string | null;
    onHot: (id: string | null) => void;
    onOpen: (a: Actuator) => void;
    picked: string[];
    pickReady: boolean;
    onPick: (id: string) => void;
}

export function SpecTable({ rows, linear, line, plotted, raw, sort, onSort, hot, onHot, onOpen, picked, pickReady, onPick }: Props) {
    // First click: the useful way round. Second: the other way. Third: back to
    // the page's own order.
    const cycle = (c: Column) => {
        const first = firstDir(c);
        if (sort?.key !== c.key) onSort({ key: c.key, dir: first });
        else onSort(sort.dir === first ? { key: c.key, dir: first === "asc" ? "desc" : "asc" } : null);
    };
    const bar = useMemo(() => {
        const column = sort && COLUMN_MAP[sort.key];
        if (!column) return null;
        const logs = ACTUATORS.map(column.value).filter((v) => v !== null && v > 0).map((v) => Math.log(v as number));
        const lo = Math.min(...logs) - 0.2;
        const hi = Math.max(...logs);
        return { key: column.key, width: (v: number | null) => (v && v > 0 ? Math.round(((Math.log(v) - lo) / (hi - lo)) * 100) : 0) };
    }, [sort]);
    const onLine = new Set(line);
    const table = columnsFor(linear);
    const pointed = (target: EventTarget) => onHot((target as HTMLElement).closest<HTMLElement>("tr[data-id]")?.dataset.id ?? null);

    return (
        <section
            id="table"
            className="ac-table"
            data-raw={raw || undefined}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
            tabIndex={0}
            aria-label="Specs of every part"
            onMouseOver={(e) => pointed(e.target)}
            onMouseLeave={() => onHot(null)}
            onFocus={(e) => pointed(e.target)}
            onBlur={() => onHot(null)}
        >
            <table>
                <thead>
                    <tr>
                        <th scope="col" className="ac-part">Part</th>
                        <th scope="col" className="ac-left">Maker</th>
                        {table.map((c) => {
                            const on = sort?.key === c.key ? sort.dir : null;
                            const tiered = isFigure(c) && c.tiers !== undefined;
                            const cls = classes(plotted.includes(c.key) && "ac-lit", (tiered || (!isFigure(c) && c.align)) && "ac-left", tiered && "ac-tiered");
                            const head = <>{c.label}<small>{on && <i>{on === "asc" ? "↑" : "↓"}</i>}{c.unit && c.unit !== "USD" && <em>{c.unit}</em>}</small></>;
                            return (
                                <th key={c.key} scope="col" className={cls} aria-sort={on ? (on === "asc" ? "ascending" : "descending") : undefined}>
                                    {isFigure(c) || c.sortable ? <button type="button" onClick={() => cycle(c)}>{head}</button> : head}
                                </th>
                            );
                        })}
                        <th scope="col">Compare</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((a) => (
                        <PartRow
                            key={a.id}
                            a={a}
                            table={table}
                            best={onLine.has(a)}
                            hot={hot === a.id}
                            plotted={plotted}
                            bar={bar}
                            onOpen={onOpen}
                            picked={picked.includes(a.id)}
                            pickable={pickReady && (picked.length < 4 || picked.includes(a.id))}
                            onPick={onPick}
                        />
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={table.length + 3} className="ac-empty">Nothing matches. Clear a filter to see more.</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </section>
    );
}

interface RowProps {
    a: Actuator;
    table: Column[];
    best: boolean;
    hot: boolean;
    plotted: string[];
    bar: { key: string; width: (v: number | null) => number } | null;
    onOpen: (a: Actuator) => void;
    picked: boolean;
    pickable: boolean;
    onPick: (id: string) => void;
}

// Memoised: pointing at a part re-renders two rows, not a hundred.
const PartRow = memo(function PartRow({ a, table, best, hot, plotted, bar, onOpen, picked, pickable, onPick }: RowProps) {
    // The one cell a tap has turned to its figure, for screens with no mouse.
    const [shown, setShown] = useState<string | null>(null);
    const category = CATEGORY_MAP[a.category];
    const maker = makerOf(a.brand);
    return (
        <tr data-id={a.id} data-best={best || undefined} data-hot={hot || undefined}>
            <th scope="row" className="ac-part">
                <PartLink actuator={a} onOpen={onOpen}>
                    <span className="ac-tile" aria-hidden="true"><ActuatorThumb actuator={a} /></span>
                    <span>
                        <b>{a.name}</b>
                        <small><i className="ac-swatch" style={{ "--hue": category.hue } as React.CSSProperties} /><span>{category.label}</span></small>
                    </span>
                </PartLink>
            </th>
            <td className="ac-left">
                <span className="ac-maker">
                    <CompanyLogo name={maker} size={24} />
                    <span>{maker}</span>
                    <CountryFlag country={a.country} />
                </span>
            </td>
            {table.map((c) => {
                const lit = plotted.includes(c.key) ? "ac-lit" : undefined;
                if (!isFigure(c)) {
                    const cell = c.cell(a);
                    return <td key={c.key} className={classes(c.align && "ac-left", cell == null && "ac-nil")}>{cell ?? "–"}</td>;
                }
                const tier = tierOf(c, a);
                const width = bar?.key === c.key ? bar.width(c.value(a)) : 0;
                const fill = width > 0 && <i className="ac-fill" style={{ width: `${width}%` }} />;
                if (!c.tiers || tier === null) {
                    const nil = c.value(a) == null;
                    return <td key={c.key} className={classes(c.tiers && "ac-left ac-tiered", lit, nil && "ac-nil")}>{nil ? "–" : c.display(a)}{fill}</td>;
                }
                return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the figure is always in the text; focusing the row's part shows it.
                    <td key={c.key} className={classes("ac-left ac-tiered", lit)} data-open={shown === c.key || undefined} onClick={() => setShown(shown === c.key ? null : c.key)}>
                        <Tier icon={c.tiers.icon} level={tier} />
                        <span className="ac-figure">{c.display(a)}{c.unit !== "USD" && <em>{c.unit}</em>}</span>
                        {fill}
                    </td>
                );
            })}
            <td>
                <label className="ac-pick" data-off={!pickable || undefined} title={picked ? "Remove from comparison" : "Add to comparison"}>
                    <input type="checkbox" aria-label={`Compare ${a.name}`} checked={picked} disabled={!pickable} onChange={() => onPick(a.id)} />
                    <span aria-hidden="true">{picked ? "✓" : "+"}</span>
                </label>
            </td>
        </tr>
    );
});
