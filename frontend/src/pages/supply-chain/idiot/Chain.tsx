import { CHAIN_GAPS, CHAIN_STEPS } from "../../../../../src/supply-chain/idiot";
import { idiotText } from "../../../../../src/supply-chain/bom/format";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { Fold } from "../../../components/ui/Fold";
import { InfoTip } from "../../../components/ui/InfoTip";
import { dollars } from "../../../../../src/supply-chain/idiot/text";

// Every step with a price on both sides, on one dollar axis where each
// gridline is ten times the last.

const MIN = 0.01;
const MAX = 1000;
const TICKS = [0.01, 0.1, 1, 10, 100, 1000];
const at = (usd: number) => (Math.log10(usd / MIN) / Math.log10(MAX / MIN)) * 100;
const tickText = (t: number) => (t < 1 ? `${Math.round(t * 100)}¢` : `$${t.toLocaleString("en-US")}`);

export function Chain() {
    return <section className="ix-section" aria-labelledby="ix-chain">
        <div className="ix-head">
            <h2 id="ix-chain">Where the price grows</h2>
            <InfoTip label="About these steps">
                Each line runs from the cost going into a step to the price coming out. Every gridline is ten times the one before it, so a line twice as long is far more than twice the growth. Magnet steps are for one kilogram in 2009. The rest are for one part in one joint.
            </InfoTip>
        </div>
        <p className="ix-sub">Making a magnet adds little at each step. Turning steel into a gear or screw adds thousands of times.</p>
        <div className="ix-chain" role="table" aria-label="Price in and price out of each step">
            <div className="ix-ticks" aria-hidden="true"><span />
                <div>{TICKS.map((t) => <span key={t} style={{ left: `${at(t)}%` }}>{tickText(t)}</span>)}</div><span />
            </div>
            {CHAIN_STEPS.map((s) => <div className="ix-step" role="row" key={s.id}>
                <span role="rowheader"><b>{s.label}</b><small>{s.scope}</small></span>
                <span className="ix-track" role="cell">
                    {TICKS.map((t) => <i key={t} className="ix-grid" style={{ left: `${at(t)}%` }} />)}
                    <i className="ix-run" style={{ left: `${at(s.from)}%`, width: `${at(s.to) - at(s.from)}%` }} />
                    <i className="ix-in" style={{ left: `${at(s.from)}%` }} />
                    <i className="ix-out" style={{ left: `${at(s.to)}%` }} />
                    <span className="sr-only">{dollars(s.from, true)} to {dollars(s.to, true)}</span>
                </span>
                <span className="ix-times" role="cell">~{idiotText(s.to / s.from)}<FootnoteRef sources={s.sources} asOf={s.asOf} confidence={s.confidence} /><small>{dollars(s.from)} to {dollars(s.to)}</small></span>
            </div>)}
        </div>
        <Fold title="Steps with no figure" count={CHAIN_GAPS.length}>
            <ul className="ix-method">{CHAIN_GAPS.map((g) => <li key={g.id}><b>{g.label}</b> {g.why}</li>)}</ul>
        </Fold>
    </section>;
}
