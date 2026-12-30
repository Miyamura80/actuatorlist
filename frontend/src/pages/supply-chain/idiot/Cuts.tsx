import { type Cut, CUTS, CUTS_WITHOUT_FIGURES, SWARF_RECOVERY } from "../../../../../src/supply-chain/idiot";
import { idiotText } from "../../../../../src/supply-chain/bom/format";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { InfoTip } from "../../../components/ui/InfoTip";
import { dollars, percent } from "../../../../../src/supply-chain/idiot/text";

const amount = (c: Cut, n: number) =>
    c.unit === "USD" ? dollars(n, true) : c.unit === "share" ? percent(n) : `~${idiotText(n)}`;

// What has been shown to shrink the gap: each bar is the after, inside the
// outline of the before.
export function Cuts() {
    return <section className="ix-section" aria-labelledby="ix-cuts">
        <h2 id="ix-cuts">What shrinks it</h2>
        <p className="ix-sub">The outline is before. The bright bar is after.</p>
        <ul className="ix-cuts">
            {CUTS.map((c) => <li key={c.id}>
                <div className="ix-cut-name"><b>{c.label}</b>
                    <InfoTip label={`The catch: ${c.label}`}>{c.catch}</InfoTip>
                    <span>{c.how}<FootnoteRef sources={c.sources} asOf={c.asOf} confidence="estimated" note={c.catch} /></span>
                </div>
                <div className="ix-cut-bar" aria-hidden="true"><i style={{ width: `${(c.after / c.before) * 100}%` }} /></div>
                <div className="ix-cut-from"><b>{amount(c, c.before)}</b> {c.beforeLabel}</div>
                <div className="ix-cut-to"><b>{amount(c, c.after)}</b> {c.afterLabel}</div>
            </li>)}
        </ul>
        <p className="ix-note">Magnet grinding dust can also be recycled: a lab process got back {percent(SWARF_RECOVERY.value)} of its rare earths<FootnoteRef sources={SWARF_RECOVERY.sources} asOf={SWARF_RECOVERY.asOf} confidence={SWARF_RECOVERY.confidence} note={SWARF_RECOVERY.note} />. We found no published figure we could open for {CUTS_WITHOUT_FIGURES.slice(0, -1).join(", ")} or {CUTS_WITHOUT_FIGURES.at(-1)}.</p>
    </section>;
}
