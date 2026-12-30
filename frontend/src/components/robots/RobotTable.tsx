import { type ReactNode, useState } from "react";
import { clickThrough } from "../../lib/click";
import { num } from "../../lib/format";
import { KIND_COLOR, KIND_NAME, liftRatio, motorCount, payloadNote, robotPanelHref, runtimeHours, totalPeakTorque } from "../../lib/robots";
import type { Robot, SortDir } from "../../types";
import { CompanyLogo } from "../CompanyLogo";
import { CountryFlag } from "../CountryFlag";
import { RobotArt } from "../RobotArt";
import { PanelLink } from "../ui/PanelLink";
import { Level, PRICE_CUTS, priceLabel, runtimeLabel, TORQUE_CUTS, WEIGHT_CUTS } from "./figures";
import { AVAILABILITY, OpenParts } from "./RobotFacts";
import "../ui/spec-table.css";
import "./robot-table.css";

interface Column {
    key: string;
    label: string;
    unit?: string;
    // What the column sorts by; without it the header is plain text.
    value?: (r: Robot) => number | null;
    // The useful way round, given by the first click.
    first?: SortDir;
    left?: boolean;
    // Null when nothing is published.
    cell: (r: Robot, raw: boolean) => ReactNode;
}

const withNote = (text: string | null, note: string | null) => text && <>{text}{note && <small className="rt-note">{note}</small>}</>;
const figure = (key: string, label: string, unit: string | undefined, value: (r: Robot) => number | null, digits = 0): Column => ({
    key, label, unit, value, first: "desc", cell: (r) => (value(r) == null ? null : num(value(r), digits)),
});

const COLUMNS: Column[] = [
    {
        key: "price", label: "Price", left: true, first: "asc", value: (r) => r.price_usd,
        cell: (r, raw) => <Level icon="usd" value={r.price_usd} cuts={PRICE_CUTS} raw={raw}>{priceLabel(r)}</Level>,
    },
    {
        key: "torque", label: "All joints, peak", left: true, first: "desc", value: totalPeakTorque,
        cell: (r, raw) => {
            const torque = totalPeakTorque(r);
            return torque && <Level icon="turn" value={torque} cuts={TORQUE_CUTS} raw={raw}>{num(torque)} N·m</Level>;
        },
    },
    {
        key: "weight", label: "Weight", left: true, first: "asc", value: (r) => r.weight_kg,
        cell: (r, raw) => r.weight_kg && <Level icon="mass" value={r.weight_kg} cuts={WEIGHT_CUTS} raw={raw}>{num(r.weight_kg, 1)} kg</Level>,
    },
    {
        key: "payload", label: "Payload", unit: "kg", first: "desc", value: (r) => r.payload_kg,
        cell: (r) => withNote(r.payload_kg == null ? null : num(r.payload_kg, 1), payloadNote(r)),
    },
    {
        key: "lift", label: "Payload ÷ weight", first: "desc", value: liftRatio,
        cell: (r) => withNote(liftRatio(r)?.toFixed(2) ?? null, payloadNote(r)),
    },
    { key: "runtime", label: "Runtime", first: "desc", value: runtimeHours, cell: (r) => (runtimeLabel(r) === "–" ? null : runtimeLabel(r)) },
    figure("dof", "DOF", undefined, (r) => r.dof),
    figure("actuators", "Actuators", undefined, (r) => motorCount(r) || null),
    figure("height", "Height", "m", (r) => r.height_m ?? null, 2),
    figure("reach", "Reach", "mm", (r) => r.reach_mm),
    figure("speed", "Top speed", "m/s", (r) => r.top_speed_mps ?? null, 1),
    {
        key: "availability", label: "Availability", left: true,
        cell: (r) => r.availability && <span className="robot-chip" data-tone={r.availability} title={r.lead_time ?? undefined}>{AVAILABILITY[r.availability]}</span>,
    },
    {
        key: "sourcing", label: "Actuators from", left: true,
        cell: (r) => r.actuator_sourcing && <span className="rt-words">{r.actuator_sourcing === "in_house" ? "In-house" : "Off the shelf"}</span>,
    },
    { key: "files", label: "Build files", left: true, cell: (r) => r.openness && <OpenParts openness={r.openness} /> },
];

function sorted(robots: Robot[], sort: { key: string; dir: SortDir } | null): Robot[] {
    const value = COLUMNS.find((c) => c.key === sort?.key)?.value;
    if (!sort || !value) return robots;
    const sign = sort.dir === "asc" ? 1 : -1;
    // Unpublished figures stay last either way round.
    return [...robots].sort((a, b) => {
        const [x, y] = [value(a), value(b)];
        if (x == null || y == null) return Number(x == null) - Number(y == null);
        return sign * (x - y);
    });
}

// Our picture of its type when a robot has no photo, or the photo fails.
function Tile({ robot }: { robot: Robot }) {
    const [failed, setFailed] = useState(false);
    return (
        <span className="ac-tile rt-tile" aria-hidden="true">
            {robot.image_url && !failed ? (
                <img src={robot.image_url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
            ) : robot.image_fallback === "blank" ? (
                <svg className="rt-no-photo" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M11 16h6l2-3h6l2 3h6v15H11zM11 34 33 10" />
                    <circle cx="22" cy="23" r="4.500" />
                </svg>
            ) : (
                <RobotArt kind={robot.kind} />
            )}
        </span>
    );
}

interface Props {
    robots: Robot[];
    // The robot a link points at, briefly highlighted.
    active: string | null;
    // The robot in the side panel.
    selected: string | null;
    raw: boolean;
    onRobot: (robotId: string) => void;
}

// Every robot as a row; clicking one opens it in the side panel.
export function RobotTable({ robots, active, selected, raw, onRobot }: Props) {
    const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(null);
    // Height means nothing for arms, nor top speed for humanoids: a column with
    // no figure in the robots shown is left out.
    const columns = COLUMNS.filter((c) => !c.value || robots.some((r) => c.value?.(r) != null));
    const cycle = (c: Column) => {
        const first = c.first ?? "desc";
        if (sort?.key !== c.key) setSort({ key: c.key, dir: first });
        else setSort(sort.dir === first ? { key: c.key, dir: first === "asc" ? "desc" : "asc" } : null);
    };
    return (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region has to be reachable by keyboard.
        <section className="ac-table rt-table" tabIndex={0} aria-label="Specs of every robot">
            <table>
                <thead>
                    <tr>
                        <th scope="col" className="ac-part">Robot</th>
                        <th scope="col" className="ac-left">Maker</th>
                        {columns.map((c) => {
                            const on = sort?.key === c.key ? sort.dir : null;
                            const head = <>{c.label}<small>{on && <i>{on === "asc" ? "↑" : "↓"}</i>}{c.unit && <em>{c.unit}</em>}</small></>;
                            return (
                                <th key={c.key} scope="col" className={c.left ? "ac-left" : undefined} aria-sort={on ? (on === "asc" ? "ascending" : "descending") : undefined}>
                                    {c.value ? <button type="button" onClick={() => cycle(c)}>{head}</button> : head}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {sorted(robots, sort).map((r) => (
                        <tr key={r.id} id={`robot-${r.id}`} data-hot={active === r.id || selected === r.id || undefined} onClick={clickThrough}>
                            <th scope="row" className="ac-part">
                                <PanelLink data-panel-link href={robotPanelHref(r.id)} aria-haspopup="dialog" onOpen={() => onRobot(r.id)}>
                                    <Tile robot={r} />
                                    <span>
                                        <b>{r.name}</b>
                                        <small><i className="ac-swatch" style={{ background: KIND_COLOR[r.kind] }} /><span>{KIND_NAME[r.kind]}</span></small>
                                    </span>
                                </PanelLink>
                            </th>
                            <td className="ac-left">
                                <span className="ac-maker">
                                    <CompanyLogo name={r.brand} size={24} />
                                    <span>{r.brand}</span>
                                    <CountryFlag country={r.country} />
                                </span>
                            </td>
                            {columns.map((c) => <td key={c.key} className={c.left ? "ac-left" : undefined}>{c.cell(r, raw) || <span className="ac-nil">–</span>}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}
