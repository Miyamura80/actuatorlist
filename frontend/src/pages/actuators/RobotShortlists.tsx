import { memo } from "react";
import {
    INCOMPLETE_PARTS,
    ROBOT_SHORTLISTS,
    type RobotShortlist,
    SHORTLIST_RULE,
} from "../../../../src/server/agent/robot-types/shortlists";
import { fieldCaveat } from "../../../../src/catalog/evidence";
import { makerOf } from "../../../../src/brands";
import { CompanyLogo } from "../../components/CompanyLogo";
import { ACTUATORS } from "../../lib/data";
import type { Actuator } from "../../types";
import { PartLink } from "./PartLink";

type OnOpen = (a: Actuator) => void;

const PARTS = new Map(ACTUATORS.map((a) => [a.id, a]));
const figure = (v: number | null) => (v == null ? "n/a" : v.toLocaleString("en-US", { maximumFractionDigits: 1 }));
const dollars = (v: number | null) => (v == null ? "quote" : `$${Math.round(v).toLocaleString("en-US")}`);

// A dagger on a figure whose sources disagree; its note sits in the fold below.
function Dagger({ part, field }: { part: Actuator; field: string }) {
    return fieldCaveat(part, field) ? <sup>†</sup> : null;
}

function Card({ list: { type, rows }, onOpen }: { list: RobotShortlist; onOpen: OnOpen }) {
    return (
        <article className="rs-card">
            <table>
                <caption>
                    <h3>{type.title}</h3>
                    <span>Rated for <b>{type.torqueNm} N·m</b>, {type.load}</span>
                </caption>
                <thead>
                    <tr>
                        <th scope="col">Part</th>
                        <th scope="col">N·m</th>
                        <th scope="col">Mass g</th>
                        <th scope="col">Price</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(({ id }) => {
                        const part = PARTS.get(id);
                        if (!part) return null;
                        return (
                            <tr key={id}>
                                <th scope="row">
                                    <PartLink actuator={part} onOpen={onOpen}>
                                        <CompanyLogo name={part.brand} size={18} />
                                        <span>{part.name}<small>{makerOf(part.brand)}</small></span>
                                    </PartLink>
                                </th>
                                <td>{figure(part.rated_torque_nm)}<Dagger part={part} field="rated_torque_nm" /></td>
                                <td>{figure(part.weight_g)}<Dagger part={part} field="weight_g" /></td>
                                <td>{dollars(part.price_usd)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <a href={type.more.path}>{type.more.label} →</a>
        </article>
    );
}

// One card per robot type: the lightest complete joint from each brand that
// holds a stated load. Parts that need other parts are listed apart.
export const RobotShortlists = memo(function RobotShortlists({ onOpen }: { onOpen: OnOpen }) {
    return (
        <section className="rs" aria-label="Shortlists by robot type">
            <div className="rs-cards">
                {ROBOT_SHORTLISTS.map((list) => <Card key={list.type.id} list={list} onOpen={onOpen} />)}
            </div>
            <div className="rs-folds">
                <details>
                    <summary>How these were picked</summary>
                    <p>{SHORTLIST_RULE}</p>
                    <ul>
                        {ROBOT_SHORTLISTS.map(({ type }) => (
                            <li key={type.id}>
                                <b>{type.title}:</b> {type.basis}
                                {type.extraRule && ` Also limited to a ${type.extraRule.text}.`}
                            </li>
                        ))}
                    </ul>
                    <p>† Sources disagree about this figure. Open the part for details.</p>
                </details>
                <details>
                    <summary>Parts that are not complete joints</summary>
                    <ul>
                        {INCOMPLETE_PARTS.map(({ kind, label, needs, parts }) => (
                            <li key={kind}>
                                <b>{label}</b> need {needs}:{" "}
                                {parts.map((a, i) => (
                                    <span key={a.id}>{i > 0 && ", "}<a href={`/actuators/${encodeURIComponent(a.id)}`}>{a.name}</a></span>
                                ))}
                            </li>
                        ))}
                    </ul>
                </details>
            </div>
        </section>
    );
});
