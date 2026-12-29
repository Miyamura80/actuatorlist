import { type ReactNode, useEffect, useState } from "react";
import type { RobotKind } from "../types";
import { ROBOTS, ROBOT_CREDIT } from "../lib/robots";
import { ACTUATORS } from "../lib/data";
import { navigate, useLocationKey } from "../lib/router";
import { BrandGlyph } from "./BrandGlyph";
import { CompanyLogo } from "./CompanyLogo";
import { DetailPanel } from "./DetailPanel";
import { RobotCard } from "./robots/RobotCard";
import { RobotCharts } from "./robots/RobotCharts";
import { RobotTable } from "./robots/RobotTable";

// Section order and headings for the grouped grid.
const GROUPS: { kind: RobotKind; title: string }[] = [
    { kind: "humanoid", title: "Humanoids" },
    { kind: "robot_arm", title: "Robot arms" },
    { kind: "quadruped", title: "Quadrupeds" },
];

// Strip the leading "#robot-" from the current hash, if it points at a card.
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
    return ROBOTS.some((r) => r.id === id) ? id : null;
}

// The ?kind= filter, when it names a known kind.
function kindParam(): RobotKind | null {
    const k = new URLSearchParams(window.location.search).get("kind");
    return GROUPS.some((g) => g.kind === k) ? (k as RobotKind) : null;
}

// /robots with one query value set (or cleared), keeping the rest of the query.
function queryHref(key: "kind" | "view", value: string | null): string {
    const q = new URLSearchParams(window.location.search);
    if (value) q.set(key, value);
    else q.delete(key);
    const qs = q.toString();
    return `${window.location.pathname}${qs ? `?${qs}` : ""}`;
}

function KindFilter({ kind }: { kind: RobotKind | null }) {
    const options: { kind: RobotKind | null; title: string; n: number }[] = [
        { kind: null, title: "All", n: ROBOTS.length },
        ...GROUPS.map((g) => ({ ...g, n: ROBOTS.filter((r) => r.kind === g.kind).length })),
    ];
    return (
        <div className="chips robot-kind-filter" role="group" aria-label="Robot type">
            {options.map((o) => (
                <button
                    type="button"
                    key={o.kind ?? "all"}
                    className="chip"
                    aria-pressed={o.kind === kind}
                    data-on={o.kind === kind}
                    onClick={() => navigate(queryHref("kind", o.kind), { keepScroll: true })}
                >
                    {o.title} <span className="chip-count">{o.n}</span>
                </button>
            ))}
        </div>
    );
}

const CARDS_ICON = <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" />;
const TABLE_ICON = <path d="M2 2.500h12v11H2zM2 6.200h12M2 9.800h12M6 6.200v7.300" />;

interface SwitchProps {
    label: string;
    // The two choices; the second is the one that is on when `on` is true.
    options: [string, string];
    // Drawn in place of the words, which then show on hover and focus.
    icons?: [ReactNode, ReactNode];
    on: boolean;
    onChange: (on: boolean) => void;
}

function Switch({ label, options, icons, on, onChange }: SwitchProps) {
    return (
        <div className="drawer-mode" role="group" aria-label={label}>
            {options.map((o, i) => (
                <button type="button" key={o} aria-pressed={on === (i === 1)} onClick={() => onChange(i === 1)}>
                    {icons ? (
                        <>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">{icons[i]}</svg>
                            <span className="robot-view-tip">{o}</span>
                        </>
                    ) : o}
                </button>
            ))}
        </div>
    );
}

export function RobotShowcase() {
    const locKey = useLocationKey();
    // A hash jump to a robot outside the filter shows every kind, so the
    // targeted card always exists.
    const hashed = ROBOTS.find((r) => r.id === hashRobotId());
    const param = kindParam();
    const kind = hashed && param && hashed.kind !== param ? null : param;
    const shown = kind ? ROBOTS.filter((r) => r.kind === kind) : ROBOTS;
    // The card the current hash points at, briefly highlighted after a jump.
    const [active, setActive] = useState<string | null>(null);
    const [opened, setOpened] = useState<string | null>(null);
    const [raw, setRaw] = useState(false);
    const table = new URLSearchParams(window.location.search).get("view") === "table";

    // On any location change (hard load, back/forward, or a palette jump that
    // pushes /robots#<id>), scroll the targeted card into view and flash it.
    // biome-ignore lint/correctness/useExhaustiveDependencies: locKey is the trigger; the effect reads live location, not a stale closure.
    useEffect(() => {
        // A link in the side panel leads to a robot behind it.
        setOpened(null);
        const id = hashRobotId();
        if (!id) {
            setActive(null);
            return;
        }
        setActive(id);
        const el = document.getElementById(`robot-${id}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        const t = setTimeout(() => setActive(null), 1800);
        return () => clearTimeout(t);
    }, [locKey]);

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
                    on={table}
                    onChange={(v) => navigate(queryHref("view", v ? "table" : null) + window.location.hash, { keepScroll: true })}
                />
                <Switch label="Show specs as" options={["Icons", "Numbers"]} on={raw} onChange={setRaw} />
            </div>

            {table ? (
                <RobotTable robots={shown} active={active} raw={raw} onOpen={setOpened} />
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
                                    <RobotCard key={r.id} robot={r} active={active === r.id} raw={raw} onOpen={setOpened} />
                                ))}
                            </div>
                        </div>
                    );
                })
            )}

            <DetailPanel
                actuator={ACTUATORS.find((a) => a.id === opened) ?? null}
                onClose={() => setOpened(null)}
                raw={raw}
                onRaw={setRaw}
            />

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
