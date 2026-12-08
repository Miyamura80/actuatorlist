import { countryName } from "../../../../../src/country-flag";
import { METAL_INVESTORS_PATH } from "../../../../../src/supply-chain/metals/investors";
import { METAL_STARTUPS_PATH } from "../../../../../src/supply-chain/metals/startups";
import { concentration } from "../../../../../src/supply-chain/concentration";
import { percent } from "../../../../../src/supply-chain/format";
import { buildersOutsideChina, companyPageHref } from "../../../../../src/supply-chain/metals/builders";
import { METALS, type MetalId } from "../../../../../src/supply-chain/metals/elements";
import {
    METAL_STAGES,
    type MetalStage,
    STAGE_LABEL_FOR,
    stageEntry,
} from "../../../../../src/supply-chain/metals/stage-shares";
import { STAGE_LABEL } from "../../../../../src/supply-chain/stages";
import { Flag } from "../../../components/Flag";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { WaffleGrid } from "../../../components/supply-chain/WaffleGrid";

// 2. Where it comes from: one stage as a 100-cell waffle, or the whole chain
// stacked so the drift toward one country shows. A stage no source splits by
// country is drawn as a gap with what is known.

const labelOf = (metal: MetalId, stage: MetalStage) => STAGE_LABEL_FOR[metal][stage] ?? STAGE_LABEL[stage];

function Stage({ metal, stage }: { metal: MetalId; stage: MetalStage }) {
    const e = stageEntry(metal, stage);
    const label = labelOf(metal, stage);
    if (e.kind === "gap")
        return <figure className="mt-gap" data-stage={stage}>
            <figcaption>{label}</figcaption>
            <p>{e.text}<FootnoteRef sources={e.sources} asOf="2026" confidence="reported" /></p>
        </figure>;
    const c = concentration(e.shares.value);
    return <div className="mt-stage" data-stage={stage}>
        {c ? <p className="mt-top" aria-label={`Top country: ${countryName(c.top.country)} ${percent(c.top.share)}`}>
            <Flag code={c.top.country} /> <b>{percent(c.top.share)}</b>
        </p> : null}
        <WaffleGrid rows={[{ id: stage, label, shares: e.shares.value, source: e.shares }]} />
    </div>;
}

// Who works this stage outside China, each linking to its country page's
// company drawer when that page is live.
function OutsideChina({ metal, stage }: { metal: MetalId; stage: MetalStage }) {
    const cs = buildersOutsideChina(metal, stage);
    if (cs.length === 0) return null;
    return <div className="mt-outside">
        <h3>Outside China <span>{cs.length}</span></h3>
        <ul>
            {cs.map((c) => {
                const href = companyPageHref(c);
                const body = <><Flag code={c.hqCountry} decorative />{c.name}</>;
                return <li key={c.id}>
                    {href ? <a className="mt-co" href={href}>{body}</a>
                        : <span className="mt-co" title={countryName(c.hqCountry)}>{body}</span>}
                </li>;
            })}
        </ul>
        <p className="mt-outside-more">
            <a href={METAL_STARTUPS_PATH}>Startups by money raised →</a>{" "}
            <a href={METAL_INVESTORS_PATH}>Who funds them →</a>
        </p>
    </div>;
}

// The element comes from the tiles in section 01; this section only names it.
export function WhereFrom({ element, stage, chain, onStage, onChain }: {
    element: MetalId;
    stage: MetalStage;
    chain: boolean;
    onStage: (s: MetalStage) => void;
    onChain: (on: boolean) => void;
}) {
    const stages = chain ? [...METAL_STAGES] : [stage];
    return <div className="mt-where">
        <div className="mt-controls">
            <a className="mt-picked" href="#what-goes-in" title="Change the element in section 01">
                {METALS.find((m) => m.id === element)?.symbol ?? element}
            </a>
            <span className="mt-seg" role="group" aria-label="Stage">
                {METAL_STAGES.map((s) => <button key={s} type="button" aria-pressed={!chain && s === stage}
                    className={!chain && s === stage ? "is-on" : undefined}
                    onClick={() => { onChain(false); onStage(s); }}>{labelOf(element, s)}</button>)}
            </span>
            <button type="button" className={`mt-chain${chain ? " is-on" : ""}`} aria-pressed={chain}
                onClick={() => onChain(!chain)}>Whole chain</button>
        </div>
        <div className={`mt-stages${chain ? " is-chain" : ""}`}>
            {stages.map((s) => <Stage key={`${element}-${s}`} metal={element} stage={s} />)}
        </div>
        {chain ? null : <OutsideChina metal={element} stage={stage} />}
    </div>;
}
