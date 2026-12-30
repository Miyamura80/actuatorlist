import type { Robot, RobotKind } from "../../types";
import { hours, usdShort } from "../../lib/format";
import { KIND_COLOR, liftRatio, payloadNote, robotCardHref, runtimeHours } from "../../lib/robots";
import { navigate } from "../../lib/router";
import { BarChart } from "../BarChart";
import type { BarItem } from "../BarChart";
import { BrandGlyph } from "../BrandGlyph";
import { Legend } from "../Legend";
import { InfoTip } from "../ui/InfoTip";
import { RobotPareto } from "./RobotPareto";

interface BarSpec {
    metric: (r: Robot) => number | null;
    fmt: (v: number) => string;
    dir: "asc" | "desc";
    // Bar label, when it must say more than the robot's name.
    label?: (r: Robot) => string;
}

// Bars for every robot the metric covers, sorted by value; the robots it
// skips are named in a footnote by the chart title, not silently dropped.
function bars(robots: readonly Robot[], { metric, fmt, dir, label = (r) => r.name }: BarSpec): { items: BarItem[]; skipped: Robot[] } {
    const rows = robots.map((r) => ({ r, v: metric(r) }));
    const items = rows
        .filter((x): x is { r: Robot; v: number } => x.v != null)
        .sort((a, b) => (dir === "asc" ? a.v - b.v : b.v - a.v))
        .map(({ r, v }) => ({
            id: r.id,
            name: label(r),
            value: v,
            display: fmt(v),
            flag: r.country_flag,
            color: KIND_COLOR[r.kind],
        }));
    return { items, skipped: rows.filter((x) => x.v == null).map((x) => x.r) };
}

interface SkipGroup {
    label: string;
    // Robots in this group; the last group takes whatever is left.
    has?: (r: Robot) => boolean;
}

// The names in each non-empty group of skipped robots.
function skipNotes(groups: SkipGroup[], skipped: Robot[]): { label: string; names: string }[] {
    let rest = skipped;
    return groups.flatMap(({ label, has }) => {
        const mine = has ? rest.filter(has) : rest;
        rest = has ? rest.filter((r) => !has(r)) : [];
        return mine.length > 0 ? [{ label, names: mine.map((r) => r.name).join(", ") }] : [];
    });
}

// Ranged prices use the low end, the cheapest way into the robot.
const cards = (robots: readonly Robot[]) => [
    {
        key: "price",
        title: "Price",
        sub: "Entry USD · log scale · lower is cheaper",
        log: true,
        skip: [{ label: "Price not published" }],
        ...bars(robots, { metric: (r) => r.price_usd, fmt: usdShort, dir: "asc" }),
    },
    {
        key: "per-dof",
        title: "Price per DOF",
        sub: "Entry USD per degree of freedom · log scale",
        log: true,
        skip: [{ label: "Price not published" }],
        ...bars(robots, { metric: (r) => (r.price_usd == null || !r.dof ? null : r.price_usd / r.dof), fmt: usdShort, dir: "asc" }),
    },
    {
        key: "runtime",
        title: "Runtime",
        sub: "Hours per charge, maker's best figure · higher is better",
        log: false,
        skip: [
            { label: "Mains-powered, no runtime", has: (r: Robot) => r.power === "mains" },
            { label: "Runtime not published" },
        ],
        ...bars(robots, { metric: runtimeHours, fmt: hours, dir: "desc" }),
    },
    {
        key: "lift",
        title: "Payload ÷ own weight",
        sub: "How much it lifts per kg of robot · higher is better",
        log: false,
        skip: [{ label: "Payload or weight not published" }],
        ...bars(robots, {
            metric: liftRatio,
            fmt: (v) => v.toFixed(2),
            dir: "desc",
            // Per-arm and whole-body figures share this chart, so say which is which.
            label: (r) => {
                const basis = payloadNote(r);
                return basis ? `${r.name} (${basis})` : r.name;
            },
        }),
    },
];

const LEGEND: { kind: RobotKind; name: string }[] = [
    { kind: "humanoid", name: "Humanoid" },
    { kind: "robot_arm", name: "Robot arm" },
    { kind: "quadruped", name: "Quadruped" },
];

// Charts over the robots on show (all of them, or one kind when filtered).
export function RobotCharts({ robots }: { robots: readonly Robot[] }) {
    const kinds = new Set(robots.map((r) => r.kind));
    return (
        <>
            <Legend
                entries={LEGEND.filter((l) => kinds.has(l.kind)).map((l) => ({
                    name: l.name,
                    color: KIND_COLOR[l.kind],
                }))}
            />
            <div className="highlights robot-costs">
                {cards(robots).map((c) => (
                    <section className="hi-card" key={c.key}>
                        <div className="hi-head">
                            <BrandGlyph className="hi-tag" />
                            <div>
                                <div className="robot-chart-title">
                                    <h3>{c.title}</h3>
                                    {c.skipped.length > 0 && (
                                        <InfoTip label={`Robots left out of the ${c.title} chart`} mark="asterisk">
                                            {skipNotes(c.skip, c.skipped).map((n) => (
                                                <span key={n.label}>
                                                    <b>{n.label}:</b> {n.names}.
                                                </span>
                                            ))}
                                        </InfoTip>
                                    )}
                                </div>
                                <p>{c.sub}</p>
                            </div>
                        </div>
                        <div className="hi-chart">
                            {c.items.length > 0 ? (
                                <BarChart
                                    items={c.items}
                                    log={c.log}
                                    onSelect={(id) => navigate(robotCardHref(id))}
                                />
                            ) : (
                                <p className="robot-chart-empty">No robot here publishes this yet.</p>
                            )}
                        </div>
                    </section>
                ))}
            </div>
            <RobotPareto robots={robots} />
        </>
    );
}
