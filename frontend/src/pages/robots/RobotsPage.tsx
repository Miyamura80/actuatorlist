import { useCallback, useEffect, useRef, useState } from "react";
import { makerOf } from "../../../../src/brands";
import { BrandGlyph } from "../../components/BrandGlyph";
import { CompanyLogo } from "../../components/CompanyLogo";
import { CopyLinkButton } from "../../components/CopyLinkButton";
import { CountryFlag } from "../../components/CountryFlag";
import { DetailPanel } from "../../components/DetailPanel";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { RobotCharts } from "../../components/robots/RobotCharts";
import { Fold } from "../../components/ui/Fold";
import { TierSwap } from "../../components/ui/Tier";
import { ACTUATORS } from "../../lib/data";
import { ROBOTS, robotCardHref } from "../../lib/robots";
import { Link, navigate, useLocationKey } from "../../lib/router";
import type { Actuator, Robot, RobotKind } from "../../types";
import { JointMap } from "./JointMap";
import { MoreAbout, SourceNote } from "./MoreAbout";
import { KINDS, type Fact, headlineFacts, levelOf } from "./robot-figures";
import { RobotTile } from "./RobotTile";
import "./robots.css";

function hashRobot(): Robot | undefined {
    try {
        const id = decodeURIComponent(window.location.hash.slice(1));
        return ROBOTS.find((r) => r.id === id);
    } catch {
        // Malformed percent-encoding names no robot.
        return undefined;
    }
}

// The ?kind= filter, when it names a known kind.
function kindParam(): RobotKind | null {
    const k = new URLSearchParams(window.location.search).get("kind");
    return KINDS.find((g) => g.kind === k)?.kind ?? null;
}

// The page with the kind filter set or cleared. The robot on show stays if it
// is still in the list.
function kindHref(kind: RobotKind | null): string {
    const q = new URLSearchParams(window.location.search);
    if (kind) q.set("kind", kind);
    else q.delete("kind");
    const robot = hashRobot();
    const query = q.toString();
    return `${window.location.pathname}${query ? `?${query}` : ""}${robot && (!kind || robot.kind === kind) ? `#${robot.id}` : ""}`;
}

function KindFilter({ kind }: { kind: RobotKind | null }) {
    const options = [
        { kind: null, title: "All", n: ROBOTS.length },
        ...KINDS.map((g) => ({ kind: g.kind, title: g.title, n: ROBOTS.filter((r) => r.kind === g.kind).length })),
    ];
    return (
        <div className="chips" role="group" aria-label="Robot type">
            {options.map((o) => (
                <button
                    type="button"
                    key={o.title}
                    className="chip"
                    aria-pressed={o.kind === kind}
                    data-on={o.kind === kind}
                    onClick={() => navigate(kindHref(o.kind), { keepScroll: true })}
                >
                    {o.title} <span className="chip-count">{o.n}</span>
                </button>
            ))}
        </div>
    );
}

// Every robot in one row; the one on show is kept in view.
function Strip({ robots, current }: { robots: readonly Robot[]; current: Robot }) {
    const strip = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = strip.current;
        const item = el?.querySelector<HTMLElement>(`[data-robot="${current.id}"]`);
        if (el && item) el.scrollLeft = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
    }, [current]);
    return (
        <nav ref={strip} className="rb-strip" aria-label="Robots">
            {robots.map((r) => (
                <a
                    key={r.id}
                    href={`#${r.id}`}
                    data-robot={r.id}
                    aria-current={r === current ? "true" : undefined}
                    onClick={(e) => {
                        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        navigate(robotCardHref(r.id));
                    }}
                >
                    <RobotTile robot={r} />
                    <span>{r.name}</span>
                </a>
            ))}
        </nav>
    );
}

function FactValue({ fact, raw }: { fact: Fact; raw: boolean }) {
    if (raw || !fact.tiers) return fact.text;
    return <TierSwap icon={fact.tiers.icon} level={levelOf(fact.tiers.value, fact.tiers.cuts)}>{fact.text}</TierSwap>;
}

function RobotHead({ robot, raw }: { robot: Robot; raw: boolean }) {
    const one = KINDS.find((k) => k.kind === robot.kind)?.one;
    return (
        <header className="rb-head">
            <RobotTile robot={robot} alt={`${robot.name} ${one} by ${robot.brand}`} />
            <div>
                <h2>
                    {robot.name}
                    <CopyLinkButton path={`/robots#${robot.id}`} label={`Copy link to ${robot.name}`} />
                </h2>
                <p className="with-logo">
                    <CompanyLogo name={makerOf(robot.brand)} size={20} />
                    <CountryFlag country={robot.country} />
                    {robot.brand}
                </p>
            </div>
            <dl className="rb-facts">
                {headlineFacts(robot).map((f) => (
                    <div key={f.label}>
                        <dt>{f.label}</dt>
                        {/* Keyed, so a figure uncovered for one robot is covered again for the next. */}
                        <dd><FactValue key={robot.id} fact={f} raw={raw} /></dd>
                    </div>
                ))}
            </dl>
        </header>
    );
}

// Drawn when first opened: seven charts nobody asked for would slow the page.
function Compare({ robots }: { robots: readonly Robot[] }) {
    const [open, setOpen] = useState(false);
    return (
        <Fold title={`Compare ${robots.length} robots by price, runtime and strength`} onToggle={setOpen}>
            {open && <RobotCharts robots={robots} />}
        </Fold>
    );
}

// One robot at a time, with the motor in each of its joints.
export function RobotsPage({ menuOpen = false }: { menuOpen?: boolean }) {
    const locKey = useLocationKey();
    const [raw, setRaw] = useState(false);
    const [part, setPart] = useState<Actuator | null>(null);
    const head = useRef<HTMLDivElement>(null);
    const named = hashRobot();
    const asked = kindParam();
    // A link to a robot outside the filter shows every kind.
    const kind = named && asked && named.kind !== asked ? null : asked;
    const shown = kind ? ROBOTS.filter((r) => r.kind === kind) : ROBOTS;
    const robot = (named ?? shown.find((r) => r.joints.length > 0) ?? shown[0]) as Robot;
    const type = KINDS.find((k) => k.kind === robot.kind);
    const parts = ACTUATORS.filter((a) => type && a.use_cases?.includes(type.useCase)).length;

    // A robot picked in a chart or in the part panel is shown at the top.
    const arrived = useRef(locKey);
    useEffect(() => {
        if (arrived.current === locKey) return;
        arrived.current = locKey;
        setPart(null);
        if (hashRobot()) head.current?.scrollIntoView?.({ block: "nearest" });
    }, [locKey]);

    const onOpen = useCallback((a: Actuator) => setPart(a), []);

    return (
        <div className="gallery-page rb-page">
            <PublicHeader path="/robots" initialOpen={menuOpen} />
            <section className="gallery-hero">
                <h1>
                    <BrandGlyph className="block-tag" />
                    Robots, down to their actuators
                </h1>
            </section>
            <div className="rb-bar">
                <KindFilter kind={kind} />
                <div className="drawer-mode" role="group" aria-label="Show specs as">
                    <button type="button" aria-pressed={!raw} onClick={() => setRaw(false)}>Icons</button>
                    <button type="button" aria-pressed={raw} onClick={() => setRaw(true)}>Numbers</button>
                </div>
            </div>
            <Strip robots={shown} current={robot} />
            <div ref={head}>
                <RobotHead robot={robot} raw={raw} />
            </div>
            {robot.joints.length > 0 ? (
                <>
                    <JointMap key={robot.id} robot={robot} raw={raw} onOpen={onOpen} />
                    <p className="rb-note">
                        The picture is an example {type?.one}, not the {robot.name}. A motor that serves several joints is listed at each.
                    </p>
                </>
            ) : (
                <p className="rb-empty">{robot.brand} has not published which motor sits in each joint.</p>
            )}
            <Link to={`/actuators?use=${type?.useCase}`} className="cta-primary rb-cta">
                See {parts} actuators for {type?.title.toLowerCase()} <span aria-hidden="true">→</span>
            </Link>
            <MoreAbout key={robot.id} robot={robot} />
            <Compare robots={shown} />
            <SourceNote />
            <PublicFooter />
            <DetailPanel actuator={part} onClose={() => setPart(null)} raw={raw} onRaw={setRaw} />
        </div>
    );
}
