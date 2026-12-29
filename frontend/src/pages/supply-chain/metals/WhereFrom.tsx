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

// 2. Where it comes from: every stage as a 100-cell waffle, side by side so the
// drift toward one country shows. A stage no source splits by country is drawn
// as a gap with what is known.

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

// Who works this stage outside China, folded under it. Each links to its
// country page's company drawer when that page is live.
function OutsideChina({ metal, stage }: { metal: MetalId; stage: MetalStage }) {
    const cs = buildersOutsideChina(metal, stage);
    if (cs.length === 0) return null;
    return <details className="mt-outside">
        <summary>Outside China <b>{cs.length}</b></summary>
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
    </details>;
}

// The element comes from the tiles in section 01; this section only names it.
export function WhereFrom({ element }: { element: MetalId }) {
    const hasCompanies = METAL_STAGES.some((s) => buildersOutsideChina(element, s).length > 0);
    return <div className="mt-where">
        <div className="mt-controls">
            <a className="mt-picked" href="#what-goes-in" title="Change the element in section 01">
                {METALS.find((m) => m.id === element)?.symbol ?? element}
            </a>
        </div>
        <div className="mt-stages">
            {METAL_STAGES.map((s) => <div key={s} className="mt-link">
                <Stage key={element} metal={element} stage={s} />
                <OutsideChina metal={element} stage={s} />
            </div>)}
        </div>
        {hasCompanies ? <p className="mt-outside-more">
            <a href={METAL_STARTUPS_PATH}>Startups by money raised →</a>{" "}
            <a href={METAL_INVESTORS_PATH}>Who funds them →</a>
        </p> : null}
    </div>;
}
