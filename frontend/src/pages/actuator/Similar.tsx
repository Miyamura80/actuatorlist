import { ActuatorThumb } from "../../components/ActuatorThumb";
import { Tier } from "../../components/ui/Tier";
import { COLUMN_MAP, isLinear, tierOf, withUnit } from "../../lib/columns";
import { compareHref } from "../../lib/compare-selection";
import { actuatorHref } from "../../lib/robots";
import type { Actuator } from "../../types";
import { nearest } from "./profile";

const SHOWN = ["peak_torque_nm", "peak_force_n", "weight_g", "price_usd"].map((key) => COLUMN_MAP[key]);

export function Similar({ actuator: a }: { actuator: Actuator }) {
    const parts = nearest(a);
    if (parts.length === 0) return null;
    return (
        <section className="part-similar" aria-label={`Parts similar to ${a.name}`}>
            <header>
                <h2>Closest in {isLinear(a) ? "force" : "torque"}</h2>
                <a href={compareHref([a.id, ...parts.map((p) => p.id)])}>Compare all {parts.length + 1}</a>
            </header>
            <ul>
                {parts.map((p) => (
                    <li key={p.id}>
                        <a href={actuatorHref(p.id)}>
                            <span className="ac-tile" aria-hidden="true"><ActuatorThumb actuator={p} /></span>
                            <span className="part-similar-text">
                                <b>{p.name}</b>
                                <small>{p.brand}</small>
                                {SHOWN.map((c) => {
                                    const level = tierOf(c, p);
                                    return c.tiers && level && (
                                        <span className="part-swap" key={c.key}>
                                            <Tier icon={c.tiers.icon} level={level} />
                                            <span><span className="sr-only">{c.label} </span>{withUnit(c, p)}</span>
                                        </span>
                                    );
                                })}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
