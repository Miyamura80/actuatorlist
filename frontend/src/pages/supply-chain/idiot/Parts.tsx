import { useMemo, useState } from "react";
import { bomCasePath } from "../../../../../src/supply-chain/bom/path";
import { idiotText } from "../../../../../src/supply-chain/bom/format";
import { type Band, PARTS } from "../../../../../src/supply-chain/idiot";
import { InfoTip } from "../../../components/ui/InfoTip";
import { TileField } from "./TileField";
import { dollars } from "../../../../../src/supply-chain/idiot/text";
import { type Mountain, layout } from "./tiles";
import { useSeen } from "./use-seen";
import { useSize } from "./use-size";

// The priced parts as mountains on their own metal, worst first, one tile a
// dollar as in the opening.

const idOf = (p: (typeof PARTS)[number]) => `${p.slug}.${p.nodeId}`;

const MOUNTAINS: Mountain[] = PARTS.map((p) => {
    const metal = Math.round(p.metal);
    const total = Math.round(p.cost);
    return {
        id: idOf(p),
        bands: [
            ...new Array<Band>(metal).fill("metal"),
            ...new Array<Band>(total - metal).fill("unknown"),
        ],
        ...(metal < 1 ? { sliver: p.metal } : {}),
    };
});

const worst = PARTS[0];
const motors = PARTS.filter((p) => p.nodeId === "frameless-motor").map((p) => Math.round(p.index)).sort((a, b) => a - b).join(" to ");

export function Parts() {
    const [box, size] = useSize({ width: 1072, height: 0 });
    const [seenRef, seen] = useSeen();
    const [none] = useState(() => []);
    const narrow = size.width < 700;
    const view = useMemo(() => layout(MOUNTAINS, {
        width: size.width,
        height: narrow ? 860 : 470,
        minCell: narrow ? 104 : 150,
        labelHeight: narrow ? 112 : 124,
        gap: narrow ? 10 : 24,
        maxPitch: narrow ? 6 : 9,
    }), [size.width, narrow]);
    return <section className="ix-section" aria-labelledby="ix-parts">
        <div className="ix-head">
            <h2 id="ix-parts">Precision steel is the worst</h2>
            <InfoTip label="About these parts">
                One tile is still one dollar. The three on the left stand on cents of steel, so their metal is drawn as a thin bright line, a little wider than true scale. All part costs are models from analysts' cost shares. Parts sold only in a bundle, such as bearings, are left out.
            </InfoTip>
        </div>
        {worst ? <p className="ix-sub">A {worst.label.toLowerCase()} costs about {idiotText(worst.index).replace("x", "")} times its steel. A motor, {motors} times its metal.</p> : null}
        <div ref={seenRef}>
            <div className="ix-field" ref={box} style={{ height: view.height }}>
                <TileField tiles={seen ? view.tiles : none} width={size.width} height={view.height} coloured={false}
                    label={PARTS.map((p) => `${p.label} in the ${p.joint}: ${dollars(p.cost)} on ${dollars(p.metal)} of metal`).join(". ")} />
                {view.cells.map((c, i) => {
                    const p = PARTS[i];
                    if (!p) return null;
                    const sliver = p.metal < 1;
                    return <div key={c.id}>
                        {sliver ? <i className="ix-sliver" aria-hidden="true" style={{ left: c.centre - 1, top: c.ground }} /> : null}
                        <div className="ix-label" style={{ left: c.left, width: c.width, top: c.ground + 12 }}>
                            <a className="ix-name" href={`${bomCasePath(p.slug)}#node=${p.nodeId}`}>{p.label}</a>
                            <span className="ix-index">~{idiotText(p.index)}</span>
                            <span className="ix-metal">{dollars(p.cost, true)} on {dollars(p.metal, true)}</span>
                            <span className="ix-meta">{p.plain}</span>
                        </div>
                    </div>;
                })}
            </div>
        </div>
    </section>;
}
