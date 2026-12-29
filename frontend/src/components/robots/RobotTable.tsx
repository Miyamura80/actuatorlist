import { Fragment, type ReactNode, useState } from "react";
import { num } from "../../lib/format";
import { KIND_COLOR, liftRatio, motorCount, payloadNote, runtimeHours, totalPeakTorque } from "../../lib/robots";
import type { Robot, RobotKind, SortDir } from "../../types";
import { CompanyLogo } from "../CompanyLogo";
import { CountryFlag } from "../CountryFlag";
import { RobotArt } from "../RobotArt";
import { Level, PRICE_CUTS, priceLabel, runtimeLabel, TORQUE_CUTS, WEIGHT_CUTS } from "./figures";
import { AVAILABILITY, OpenParts } from "./RobotFacts";
import { MotorList } from "./RobotLoadout";
import "../ui/spec-table.css";
import "./robot-table.css";

const KIND_NAME: Record<RobotKind, string> = { humanoid: "Humanoid", robot_arm: "Robot arm", quadruped: "Quadruped" };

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
            ) : (
                robot.image_fallback !== "blank" && <RobotArt kind={robot.kind} />
            )}
        </span>
    );
}

interface Props {
    robots: Robot[];
    // The robot a link points at, briefly highlighted.
    active: string | null;
    raw: boolean;
    onOpen: (actuatorId: string) => void;
}

// Every robot as a row. Opening one shows its motors and notes underneath.
export function RobotTable({ robots, active, raw, onOpen }: Props) {
    const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(null);
    const [open, setOpen] = useState<string | null>(null);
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
                        <Fragment key={r.id}>
                            <tr id={`robot-${r.id}`} data-hot={active === r.id || open === r.id || undefined}>
                                <th scope="row" className="ac-part">
                                    <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                                        <Tile robot={r} />
                                        <span>
                                            <b>{r.name}</b>
                                            <small><i className="ac-swatch" style={{ background: KIND_COLOR[r.kind] }} /><span>{KIND_NAME[r.kind]}</span></small>
                                        </span>
                                    </button>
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
                            {open === r.id && (
                                <tr className="rt-more">
                                    <td colSpan={columns.length + 2}>
                                        <div>
                                            <p>{r.summary}</p>
                                            <MotorList robot={r} onOpen={onOpen} />
                                            {r.lead_time && <p>Availability: {r.lead_time}</p>}
                                            {r.runtime_note && <p>Runtime: {r.runtime_note}</p>}
                                            {r.notes && <p>{r.notes}</p>}
                                            {r.product_url && <a className="robot-link" href={r.product_url} target="_blank" rel="noopener noreferrer">Product page →</a>}
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </Fragment>
                    ))}
                </tbody>
            </table>
        </section>
    );
}
