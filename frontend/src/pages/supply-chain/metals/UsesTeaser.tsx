import { Suspense, lazy } from "react";
import { METAL_MARKET_PATH, METAL_USES, UNSPLIT_METALS } from "../../../../../src/supply-chain/metals/demand";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { InfoTip } from "../../../components/ui/InfoTip";

// 6. What it goes into: the end-use Sankey from /metals/market, with the
// element picked in section 01 lit. The chart loads in its own chunk.

const MetalUseSankey = lazy(() => import("./MetalUseSankey"));
const HEIGHT = 300;
const SOURCES = [...new Set(METAL_USES.flatMap((m) => m.shares.flatMap((s) => s.share.sources)))];

export function UsesTeaser({ element, onElement }: { element: MetalId; onElement: (id: MetalId) => void }) {
    const gap = UNSPLIT_METALS.find((u) => u.metal === element);
    return (
        <div className="mt-uses mt-flows">
            <Suspense fallback={<div style={{ height: HEIGHT + 32 }} aria-busy="true" />}>
                <MetalUseSankey selected={gap ? null : element} onSelect={onElement} height={HEIGHT} />
            </Suspense>
            {gap ? <p className="mt-note">{gap.text}</p> : null}
            <div className="mt-uses-more">
                <a href={METAL_MARKET_PATH}>Market size and forecasts →</a>
                <InfoTip label="About the uses of each metal">
                    Each metal is drawn at the same size. Rare earths: EU end uses, 2016 to 2020. Cobalt: world, 2025. Cobalt shares and the parts that are not split are our arithmetic.
                </InfoTip>
                <FootnoteRef sources={SOURCES} asOf="2025" confidence="estimated" />
                <small>partly our estimate</small>
            </div>
        </div>
    );
}
