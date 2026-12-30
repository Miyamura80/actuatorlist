import { investorsCard } from "../../../src/investors-card";
import { CompanyLogo } from "../../src/components/CompanyLogo";

// /investors: every fund as a tile, coloured by its strongest bet.

const CSS = `
.kicker { margin-top: 38px; }
h1 { font-size: 54px; line-height: 1.06; }
h1 em { font-style: normal; color: #b4bcbe; }
.funds { display: grid; grid-template-columns: repeat(6, 1fr); gap: 9px; margin-top: 28px; }
.tile { display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 8px 0 9px; border: 1px solid; border-left-width: 5px; font: 600 17px/1.08 var(--sans); letter-spacing: -0.01em; }
.company-logo { flex: none; box-sizing: border-box; border-radius: 3px; object-fit: contain; }
.company-logo-light { background: #e9eced; padding: 2px; }
.none { border-color: #b4bcbe88; border-left-width: 1px; color: #b4bcbe; background: repeating-linear-gradient(135deg, #3a4142 0 1.5px, transparent 1.5px 7px); }
.direct { border-color: var(--cyan); background: #33403f; }
.adj { border-color: #5fb3af; background: #182b2a; }
.hw { border-color: #2d5856; background: #0b1414; }
.key { display: flex; gap: 28px; margin-top: 22px; font: 500 16px/1 var(--mono); color: var(--muted); }
.key span { display: flex; align-items: center; gap: 9px; }
.key i { width: 14px; height: 14px; border: 1px solid; }
.key .direct { background: var(--cyan); }
.key .adj { background: #5fb3af; }
.key .hw { background: #2d5856; }
`;

export function investors() {
    const card = investorsCard();
    const body = (
        <>
            <style>{CSS}</style>
            <p className="kicker">Investors</p>
            <h1>
                {card.out} of {card.total} top funds are
                <br />
                <em>still on the sidelines</em> of actuation
            </h1>
            <div className="funds">
                {card.tiers.flatMap(({ tier, funds }) =>
                    funds.map((name) => (
                        <div key={name} className={`tile ${tier}`}>
                            <CompanyLogo name={name} size={30} />
                            <span>{name}</span>
                        </div>
                    )),
                )}
            </div>
            <div className="key">
                {card.tiers.map(({ tier, label }) => (
                    <span key={tier}>
                        <i className={tier} />
                        {label}
                    </span>
                ))}
            </div>
        </>
    );
    return { card, body };
}
