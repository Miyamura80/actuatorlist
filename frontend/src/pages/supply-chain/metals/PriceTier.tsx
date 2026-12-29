import { useEffect, useId, useRef, useState } from "react";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import {
    metalPrice,
    PRICE_TIERS,
    type PriceTier,
    TIER_BASIS,
    tierEvidence,
    tierRange,
} from "../../../../../src/supply-chain/metals/price-tier";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";

// One to five dollar signs. The unfilled ones stay visible, so the mark
// carries its own scale.
function Signs({ tier }: { tier: PriceTier }) {
    return <span className="mt-signs" aria-hidden="true">
        {PRICE_TIERS.map((b) => <span key={b.tier} className={b.tier <= tier ? "is-lit" : undefined}>$</span>)}
    </span>;
}

export function PriceMark({ metal }: { metal: MetalId }) {
    const { tier, label } = metalPrice(metal).band;
    return <span className="mt-price" role="img" aria-label={`Price: ${tier} out of ${PRICE_TIERS.length}, ${label}`}>
        <Signs tier={tier} />
    </span>;
}

// What the signs stand for. Opens on hover and keyboard focus (CSS) and on
// tap (state); Escape or a tap elsewhere closes it.
export function PriceLegend() {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLSpanElement>(null);
    const id = useId();
    const evidence = tierEvidence();
    useEffect(() => {
        if (!open) return;
        const away = (e: Event) => {
            if (!root.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", away);
        return () => document.removeEventListener("pointerdown", away);
    }, [open]);
    return <span className="mt-legend">
        <span ref={root} className={`mt-legend-box${open ? " is-open" : ""}`}>
            <button type="button" aria-expanded={open} aria-describedby={id}
                onClick={() => setOpen((v) => !v)}
                onBlur={() => setOpen(false)}
                onKeyDown={(e) => {
                    if (e.key !== "Escape") return;
                    setOpen(false);
                    e.currentTarget.blur();
                }}>
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <circle cx="6" cy="6" r="5.4" fill="none" stroke="currentColor" />
                    <path d="M6 5.4v3.2M6 3.2v1" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                $ = rough price per kg
            </button>
            <span role="tooltip" id={id} className="mt-legend-tip">
                <b>US$ per kg</b>
                {PRICE_TIERS.map((b) => <span key={b.tier} className="mt-legend-row">
                    <span role="img" aria-label={`${b.tier} of ${PRICE_TIERS.length}`}><Signs tier={b.tier} /></span>
                    <span>{tierRange(b.tier)}</span>
                </span>)}
                <span className="mt-legend-note">As of {evidence.asOf}. {TIER_BASIS}</span>
            </span>
        </span>
        <FootnoteRef sources={evidence.sources} asOf={evidence.asOf} confidence="estimated" />
    </span>;
}
