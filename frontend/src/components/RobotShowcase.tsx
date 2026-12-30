import { useEffect, useState } from "react";
import type { RobotKind } from "../types";
import { actuatorHref, ROBOTS, ROBOT_CREDIT, withQuery } from "../lib/robots";
import { ACTUATORS } from "../lib/data";
import { Link, navigate, useLocationKey } from "../lib/router";
import { BrandGlyph } from "./BrandGlyph";
import { CompanyLogo } from "./CompanyLogo";
import { DetailPanel } from "./DetailPanel";
import { RobotArt } from "./RobotArt";
import { RobotCard } from "./robots/RobotCard";
import { RobotCharts } from "./robots/RobotCharts";
import { RobotPanel } from "./robots/RobotPanel";
import { RobotTable } from "./robots/RobotTable";
import { SpecSwitch, Switch } from "./ui/Switch";

// Section order and headings for the grouped grid.
const GROUPS: { kind: RobotKind; title: string; useCase: string }[] = [
    { kind: "humanoid", title: "Humanoids", useCase: "humanoid_joint" },
    { kind: "robot_arm", title: "Robot arms", useCase: "robot_arm" },
    { kind: "quadruped", title: "Quadrupeds", useCase: "quadruped_leg" },
];

// The robot the hash points at: "#<id>", or "#robot-<id>" as some links have it.
function hashRobotId(): string | null {
    const h = window.location.hash;
    if (!h.startsWith("#")) return null;
    let id: string;
    try {
        id = decodeURIComponent(h.slice(1));
    } catch {
        // Malformed percent-encoding: ignore the target rather than throwing
        // out of the effect, matching main.tsx's handling of bad paths.
        return null;
    }
    return ROBOTS.find((r) => r.id === id || `robot-${r.id}` === id)?.id ?? null;
}

// The ?kind= filter, when it names a known kind.
function kindParam(): RobotKind | null {
    const k = new URLSearchParams(window.location.search).get("kind");
    return GROUPS.some((g) => g.kind === k) ? (k as RobotKind) : null;
}

// Picture tabs: one per robot type, and all three pictures for "All". A picked
// type also links to the catalog's actuators for it.
function KindFilter({ kind }: { kind: RobotKind | null }) {
    const options: { kind: RobotKind | null; title: string; art: RobotKind[]; n: number }[] = [
        { kind: null, title: "All", art: GROUPS.map((g) => g.kind), n: ROBOTS.length },
        ...GROUPS.map((g) => ({ ...g, art: [g.kind], n: ROBOTS.filter((r) => r.kind === g.kind).length })),
    ];
    const picked = GROUPS.find((g) => g.kind === kind);
    return (
        <div className="kind-filter">
            <div className="kind-tabs" role="group" aria-label="Robot type">
                {options.map((o) => (
                    <button
                        type="button"
                        key={o.kind ?? "all"}
                        className="kind-tab"
                        aria-pressed={o.kind === kind}
                        onClick={() => navigate(withQuery({ kind: o.kind }), { keepScroll: true })}
                    >
                        <span className="kind-art">
                            {o.art.map((k) => <RobotArt key={k} kind={k} />)}
                        </span>
                        <span className="kind-name">
                            {o.title} <span className="chip-count">{o.n}</span>
                        </span>
                    </button>
                ))}
            </div>
            {picked && (
                <Link to={`/actuators?use=${picked.useCase}`} className="kind-actuators">
                    {ACTUATORS.filter((a) => a.use_cases?.includes(picked.useCase)).length} actuators for {picked.title.toLowerCase()} →
                </Link>
            )}
        </div>
    );
}

const CARDS_ICON = <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />;
const TABLE_ICON = <path d="M2 2.500h12v11H2zM2 6.200h12M2 9.800h12M6 6.200v7.300" />;

// The side panel, all from the URL: ?sel= is a robot, ?motor= an actuator that
// has taken its place (or was opened straight from a card).
function panelParams() {
    const q = new URLSearchParams(window.location.search);
    return {
        robot: ROBOTS.find((r) => r.id === q.get("sel")) ?? null,
        motor: ACTUATORS.find((a) => a.id === q.get("motor")) ?? null,
    };
}

// Like the catalog's panel, opening one adds no step to the Back button.
const showPanel = (sel: string | null, motor: string | null = null) =>
    navigate(withQuery({ sel, motor }, window.location.hash), { keepScroll: true, replace: true });

export function RobotShowcase() {
    useLocationKey();
    // A hash jump to a robot outside the filter shows every kind, so the
    // targeted card always exists.
    const target = hashRobotId();
    const hashed = ROBOTS.find((r) => r.id === target);
    const param = kindParam();
    const kind = hashed && param && hashed.kind !== param ? null : param;
    const shown = kind ? ROBOTS.filter((r) => r.kind === kind) : ROBOTS;
    // The card the current hash points at, briefly highlighted after a jump.
    const [active, setActive] = useState<string | null>(null);
    const [raw, setRaw] = useState(false);
    const cards = new URLSearchParams(window.location.search).get("view") === "cards";
    const { robot, motor } = panelParams();
    // Set while one panel has replaced another: the motor to return focus to
    // after going back, or "" when there is none.
    const [swapped, setSwapped] = useState<string | null>(null);
    const open = (sel: string) => {
        setSwapped(null);
        showPanel(sel);
    };
    const swap = (sel: string, from = "") => {
        setSwapped(from);
        showPanel(sel);
    };
    const close = () => showPanel(null);

    // When the targeted robot changes (hard load, back/forward, or a palette
    // jump that pushes /robots#<id>), scroll it into view and flash it. A
    // switch of view keeps the target, so it stays put.
    useEffect(() => {
        if (!target) {
            setActive(null);
            return;
        }
        setActive(target);
        const el = document.getElementById(`robot-${target}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        const t = setTimeout(() => setActive(null), 1800);
        return () => clearTimeout(t);
    }, [target]);

    return (
        <section className="home-robots">
            <h2 className="block-title">
                <BrandGlyph className="block-tag" />
                Robots, down to their actuators
            </h2>
            <p className="block-sub">
                Real robots mapped to the parts that move them. Every joint links to
                the actuator that drives it.
            </p>

            <KindFilter kind={kind} />

            <RobotCharts robots={shown} />

            <div className="robot-view">
                <Switch
                    label="Show robots as"
                    options={["Cards", "Table"]}
                    icons={[CARDS_ICON, TABLE_ICON]}
                    on={!cards}
                    onChange={(table) => navigate(withQuery({ view: table ? null : "cards" }, window.location.hash), { keepScroll: true })}
                />
                <SpecSwitch raw={raw} onRaw={setRaw} />
            </div>

            {!cards ? (
                <RobotTable robots={shown} active={active} selected={robot?.id ?? null} raw={raw} onRobot={open} />
            ) : (
                GROUPS.map((g) => {
                    const robots = shown.filter((r) => r.kind === g.kind);
                    if (robots.length === 0) return null;
                    return (
                        <div key={g.kind} className="robot-group">
                            <h3 className="robot-group-title">
                                {g.title} <span>{robots.length}</span>
                            </h3>
                            <div className="robot-grid">
                                {robots.map((r) => (
                                    <RobotCard key={r.id} robot={r} active={active === r.id} raw={raw} onOpen={(id) => showPanel(null, id)} onRobot={open} />
                                ))}
                            </div>
                        </div>
                    );
                })
            )}

            {motor ? (
                <DetailPanel
                    actuator={motor}
                    onClose={close}
                    raw={raw}
                    onRaw={setRaw}
                    back={robot ? { label: robot.name, onClick: () => swap(robot.id, motor.id) } : undefined}
                    onRobot={swap}
                />
            ) : robot && (
                <RobotPanel
                    robot={robot}
                    onClose={close}
                    raw={raw}
                    onRaw={setRaw}
                    onMotor={(id) => showPanel(robot.id, id)}
                    still={swapped != null}
                    focusHref={swapped ? actuatorHref(swapped) : undefined}
                />
            )}

            <p className="robot-credit">
                YAM actuator loadout compiled with info from {ROBOT_CREDIT.name} (
                <a href={ROBOT_CREDIT.org_url} target="_blank" rel="noopener noreferrer" className="with-logo">
                    <CompanyLogo name={ROBOT_CREDIT.org} size={14} />
                    {ROBOT_CREDIT.org}
                </a>
                ), which uses the YAM arms. Arm specs from i2rt.com, doc.i2rt.com and
                Damiao datasheets. Humanoid lineup via{" "}
                <a href="https://humanoids.fyi/" target="_blank" rel="noopener noreferrer">
                    humanoids.fyi
                </a>
                , specs from each maker's own pages. Quadruped specs from maker pages,
                spec sheets, launch coverage and retailer listings; a joint reads
                "motor not named" when no source names its motor.
            </p>
        </section>
    );
}
