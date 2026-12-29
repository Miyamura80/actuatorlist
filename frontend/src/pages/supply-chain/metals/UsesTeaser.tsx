import { Suspense, lazy } from "react";
import { METAL_MARKET_PATH, METAL_USES, UNSPLIT_METALS } from "../../../../../src/supply-chain/metals/demand";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";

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
            <p className="mt-note">
                {gap ? `${gap.text} ` : ""}Same size per metal. Rare earths: EU, 2016 to 2020. Cobalt: world, 2025.
                <FootnoteRef sources={SOURCES} asOf="2025" confidence="estimated" />
            </p>
            <p className="mt-uses-more">
                <a href={METAL_MARKET_PATH}>Market size and forecasts →</a>
            </p>
        </div>
    );
}
