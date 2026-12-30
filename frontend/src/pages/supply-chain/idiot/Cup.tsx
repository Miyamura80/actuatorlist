import { useEffect, useMemo, useState } from "react";
import { CUP, METAL_LOSSES, cupLostSteelUsd } from "../../../../../src/supply-chain/idiot";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { Fold } from "../../../components/ui/Fold";
import { InfoTip } from "../../../components/ui/InfoTip";
import { TileField } from "./TileField";
import { dollars, percent } from "../../../../../src/supply-chain/idiot/text";
import { cupScenes } from "./tiles";
import { useSeen } from "./use-seen";
import { useSize } from "./use-size";

const share = (CUP.billetG.value - CUP.partG.value) / CUP.billetG.value;

// Lost metal at each step, as one bar per 100 g bought.
function Losses() {
    return <ul className="ix-losses">
        {METAL_LOSSES.map((l) => <li key={l.id}>
            <span>{l.label}</span>
            <span className="ix-bar" aria-hidden="true">
                <i style={{ width: percent(l.lost.value) }} />
                {l.lost.range ? <u style={{ left: percent(l.lost.range[0]), width: percent(l.lost.range[1] - l.lost.range[0]) }} /> : null}
            </span>
            <SourcedValue value={l.lost} />
        </li>)}
    </ul>;
}

// One steel cup, carved from its block a gram at a time.
export function Cup() {
    const [box, size] = useSize({ width: 640, height: 0 });
    const [seenRef, seen] = useSeen(0.6);
    const [cut, setCut] = useState(false);
    useEffect(() => {
        if (!seen) return;
        const timer = setTimeout(() => setCut(true), 900);
        return () => clearTimeout(timer);
    }, [seen]);
    const height = Math.round(size.width * 0.52);
    const { block, carved } = useMemo(
        () => cupScenes(CUP.billetG.value, CUP.partG.value, size.width, height),
        [size.width, height],
    );
    return <section className="ix-section" aria-labelledby="ix-cup">
        <div className="ix-head">
            <h2 id="ix-cup">One steel cup, cut from a block</h2>
            <InfoTip label="About the steel cup">
                The bending cup inside a strain-wave gear, 50 mm across. Steel lost is valued at the steel price on our bill of materials page. The cost is a 2016 estimate in an open research paper.
            </InfoTip>
        </div>
        <p className="ix-sub">{percent(share)} of the steel is cut off and thrown away. The steel is cheap. The cutting is not.</p>
        <div className="ix-cup" ref={seenRef}>
            <div className="ix-field" ref={box} style={{ height }}>
                <TileField tiles={cut ? carved : block} width={size.width} height={height}
                    label={`${CUP.billetG.value} grams of steel go in, one tile a gram. ${CUP.partG.value} grams are left in the cup.`} />
            </div>
            <dl className="ix-facts">
                <div data-band="metal"><dt>Left in the cup</dt><dd>{CUP.partG.value} g<FootnoteRef sources={CUP.partG.sources} asOf={CUP.partG.asOf} confidence={CUP.partG.confidence} note={CUP.partG.note} /> <small>of {CUP.billetG.value} g</small></dd></div>
                <div data-band="lost"><dt>Steel thrown away</dt><dd>{dollars(cupLostSteelUsd(), true)}</dd></div>
                <div><dt>Cost of the finished cup</dt><dd>~${CUP.cutUsd.value}<FootnoteRef sources={CUP.cutUsd.sources} asOf={CUP.cutUsd.asOf} confidence={CUP.cutUsd.confidence} note={CUP.cutUsd.note} /></dd></div>
                <button type="button" className="ix-replay" onClick={() => setCut((c) => !c)}>{cut ? "Show the block" : "Cut the cup"}</button>
            </dl>
        </div>
        <Fold title="Metal lost at other steps" headline={`${percent(Math.min(...METAL_LOSSES.map((l) => l.lost.value)))} to ${percent(share)}`}>
            <p className="ix-note">Share of the metal bought that does not end up in the part. A thin line shows the published range. Much of it is sold or melted again.</p>
            <Losses />
        </Fold>
    </section>;
}
