import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActuatorThumb } from "../../components/ActuatorThumb";
import { BrandGlyph } from "../../components/BrandGlyph";
import { TierSwap } from "../../components/ui/Tier";
import { COLUMN_MAP } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import { num } from "../../lib/format";
import { ROBOT_MOTORS } from "../../lib/robots";
import { figurePoster } from "../../three/kit-ui";
import type { Actuator, Robot, RobotJoint } from "../../types";
import { PartLink } from "../actuators/PartLink";
import { type PlacedJoint, placeJoints } from "./joint-zones";
import { KINDS, levelOf } from "./robot-figures";

const PARTS = new Map(ACTUATORS.map((a) => [a.id, a]));
const PEAK = COLUMN_MAP.peak_torque_nm?.tiers;

interface MapProps {
    robot: Robot;
    raw: boolean;
    onOpen: (a: Actuator) => void;
}

function Peak({ value, raw }: { value: number; raw: boolean }) {
    // Two places for hobby servos under 1 N·m, which would round to 0 or 1.
    const text = `${num(value, value < 1 ? 2 : 0)} N·m`;
    if (raw || !PEAK) return <b className="rb-peak">{text}</b>;
    return <TierSwap icon={PEAK.icon} level={levelOf(value, PEAK.cuts)}>{text}</TierSwap>;
}

function MotorRow({ joint, raw, onOpen }: { joint: RobotJoint } & Omit<MapProps, "robot">) {
    const motor = joint.motor ? ROBOT_MOTORS[joint.motor] : undefined;
    const part = motor?.actuator_id ? PARTS.get(motor.actuator_id) : undefined;
    const body = (
        <>
            <span className="rb-part">{part ? <ActuatorThumb actuator={part} /> : <BrandGlyph />}</span>
            <span className="rb-motor-text">
                <b>{motor?.name ?? "Motor not named"}</b>
                <small>{joint.count}× {joint.role}</small>
            </span>
        </>
    );
    return (
        <li className="rb-motor">
            {part ? (
                <PartLink actuator={part} onOpen={onOpen}>{body}</PartLink>
            ) : motor?.product_url ? (
                <a href={motor.product_url} target="_blank" rel="noopener noreferrer">{body}</a>
            ) : (
                <span>{body}</span>
            )}
            {motor?.peak_torque_nm != null && <Peak value={motor.peak_torque_nm} raw={raw} />}
        </li>
    );
}

// Lines from each card to its joint, in pixels of the map. Empty while the
// cards are stacked under the picture, where numbers stand in for the lines.
function useWires(placed: PlacedJoint[]) {
    const box = useRef<HTMLDivElement>(null);
    const [wires, setWires] = useState<string[]>([]);
    useLayoutEffect(() => {
        const el = box.current;
        if (!el) return;
        const measure = () => {
            const at = el.getBoundingClientRect();
            const picture = el.querySelector(".rb-picture")?.getBoundingClientRect();
            if (!picture) return;
            const next = placed.map(({ zone }, i) => {
                const card = el.querySelector(`[data-joint="${i}"]`)?.getBoundingClientRect();
                const left = zone.side === "left";
                if (!card || (left ? card.right > picture.left : card.left < picture.right)) return "";
                const x = (left ? card.right : card.left) - at.left;
                const y = card.top - at.top + card.height / 2;
                const bend = x + (left ? 22 : -22);
                const toX = picture.left - at.left + (zone.at[0] / 100) * picture.width;
                const toY = picture.top - at.top + (zone.at[1] / 100) * picture.height;
                return `M${x} ${y}H${bend}L${toX} ${toY}`;
            });
            setWires((was) => (was.join() === next.join() ? was : next));
        };
        measure();
        const watch = new ResizeObserver(measure);
        watch.observe(el);
        for (const card of el.querySelectorAll("[data-joint]")) watch.observe(card);
        return () => watch.disconnect();
    }, [placed]);
    return { box, wires };
}

// The robot with a card for every joint around it. Pointing at a card lights
// its line and its place on the robot.
export function JointMap({ robot, raw, onOpen }: MapProps) {
    const placed = useMemo(() => placeJoints(robot), [robot]);
    const { box, wires } = useWires(placed);
    const [lit, setLit] = useState<number | null>(null);
    const kind = KINDS.find((k) => k.kind === robot.kind);
    const cards = (side: "left" | "right") => (
        <div className={`rb-side rb-${side}`}>
            {placed.map(({ zone, joints }, i) =>
                zone.side !== side ? null : (
                    <section
                        key={zone.name}
                        className="rb-joint"
                        data-joint={i}
                        style={{ order: i }}
                        onPointerEnter={() => setLit(i)}
                        onPointerLeave={() => setLit(null)}
                        onFocus={() => setLit(i)}
                        onBlur={() => setLit(null)}
                    >
                        <h3><i aria-hidden="true">{i + 1}</i>{zone.name}</h3>
                        <ul>{joints.map((j) => <MotorRow key={j.role} joint={j} raw={raw} onOpen={onOpen} />)}</ul>
                    </section>
                ),
            )}
        </div>
    );
    return (
        <div ref={box} className="rb-map" data-kind={robot.kind} data-lit={lit != null}>
            {cards("left")}
            <div className="rb-body">
                <div className="rb-picture">
                    <img src={figurePoster(robot.kind)} alt={`Example ${kind?.one ?? "robot"} with its actuators in cyan`} decoding="async" />
                    {placed.map(({ zone }, i) => (
                        <i key={zone.name} className="rb-dot" data-on={lit === i} style={{ left: `${zone.at[0]}%`, top: `${zone.at[1]}%` }} aria-hidden="true">{i + 1}</i>
                    ))}
                </div>
            </div>
            {cards("right")}
            <svg className="rb-wires" aria-hidden="true">
                {wires.map((d, i) => d && <path key={placed[i]?.zone.name ?? i} d={d} data-on={lit === i} />)}
            </svg>
        </div>
    );
}
