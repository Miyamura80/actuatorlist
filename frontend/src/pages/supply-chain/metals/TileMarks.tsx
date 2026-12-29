import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { METALS, type MetalId } from "../../../../../src/supply-chain/metals/elements";
import {
    humanoidMass,
    MASS_BASIS,
    MASS_TIERS,
    massRangeText,
    massSources,
    massText,
} from "../../../../../src/supply-chain/metals/humanoid-mass";
import {
    metalPrice,
    PRICE_TIERS,
    TIER_BASIS,
    tierEvidence,
    tierRange,
} from "../../../../../src/supply-chain/metals/price-tier";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";

function Weight() {
    return <svg className="mt-weight" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <path d="M4 5.2 3.5 3A1.5 1.5 0 0 1 5 1.1h2A1.5 1.5 0 0 1 8.5 3L8 5.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M6 4a4 4 0 0 1 2.9 7H3.100A4 4 0 0 1 6 4z" fill="currentColor" />
    </svg>;
}

// Five steps of one glyph. The unlit ones stay visible, so the mark carries
// its own scale.
function Marks({ glyph, lit }: { glyph: ReactNode; lit: number }) {
    return <span className="mt-marks" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= lit ? "is-lit" : undefined}>{glyph}</span>)}
    </span>;
}

export function PriceMark({ metal }: { metal: MetalId }) {
    const { tier, label } = metalPrice(metal).band;
    return <span className="mt-price" role="img" aria-label={`Price: ${tier} out of ${PRICE_TIERS.length}, ${label}`}>
        <Marks glyph="$" lit={tier} />
    </span>;
}

export function MassMark({ metal }: { metal: MetalId }) {
    const { tier } = humanoidMass(metal);
    const text = massText(metal);
    return <span className="mt-mass" role="img"
        aria-label={`In one humanoid: ${text.replace("~", "about ")}${tier ? `, ${tier} out of ${MASS_TIERS.length}` : ""}`}>
        <Marks glyph={<Weight />} lit={tier ?? 0} />
        <span className="mt-grams">{text}</span>
    </span>;
}

// What a row of marks stands for. Opens on hover, keyboard focus, click and
// tap; closes on Escape, a press elsewhere or a second press.
function Key({ label, sources, asOf, children }: {
    label: ReactNode;
    sources: string[];
    asOf: string;
    children: ReactNode;
}) {
    // "hover" closes when the pointer or focus leaves; "pinned" was pressed.
    const [open, setOpen] = useState<"hover" | "pinned" | null>(null);
    const root = useRef<HTMLSpanElement>(null);
    // A pointer press also focuses the button; only keyboard focus opens it.
    const pressing = useRef(false);
    const id = useId();
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
        const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [open]);
    const hover = () => setOpen((o) => o ?? "hover");
    return <span className="mt-key">
        <span ref={root} className="mt-key-box"
            onPointerEnter={(e) => e.pointerType === "mouse" && hover()}
            onPointerLeave={(e) => e.pointerType === "mouse" && setOpen((o) => (o === "hover" ? null : o))}>
            <button type="button" aria-expanded={open !== null} aria-describedby={id}
                onPointerDown={() => { pressing.current = true; }}
                onFocus={() => { if (!pressing.current) hover(); }}
                onBlur={() => {
                    pressing.current = false;
                    setOpen(null);
                }}
                onClick={() => {
                    pressing.current = false;
                    setOpen((o) => (o === "pinned" ? null : "pinned"));
                }}>
                {label}
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <circle cx="6" cy="6" r="5.4" fill="none" stroke="currentColor" />
                    <path d="M6 5.400v3.200M6 3.200v1" stroke="currentColor" strokeWidth="1.2" />
                </svg>
            </button>
            <span role="tooltip" id={id} className="mt-key-tip" hidden={open === null}>{children}</span>
        </span>
        <FootnoteRef sources={sources} asOf={asOf} confidence="estimated" />
    </span>;
}

export function PriceKey() {
    const { sources, asOf } = tierEvidence();
    return <Key label={<><b>$</b> rough price per kg</>} sources={sources} asOf={asOf}>
        {PRICE_TIERS.map((b) => <span key={b.tier} className="mt-key-row">
            <span role="img" aria-label={`${b.tier} of ${PRICE_TIERS.length}`}><Marks glyph="$" lit={b.tier} /></span>
            <span>{tierRange(b.tier)}</span>
        </span>)}
        <span className="mt-key-note">US$ per kg as of {asOf}. {TIER_BASIS}</span>
    </Key>;
}

export function MassKey() {
    const steps = MASS_TIERS.slice(1).map((b) => b.from).join(", ");
    return <Key label={<><Weight /> in one humanoid, estimate</>} sources={massSources()} asOf={humanoidMass("nd").grams.asOf}>
        {METALS.map((m) => <span key={m.id} className="mt-key-row">
            <span>{m.symbol}</span><span>{massRangeText(m.id)}</span>
        </span>)}
        <span className="mt-key-note">{MASS_BASIS} Steps at {steps} g.</span>
    </Key>;
}
