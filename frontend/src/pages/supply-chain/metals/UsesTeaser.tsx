import { METAL_MARKET_PATH } from "../../../../../src/paths";
import { Suspense, lazy } from "react";
import { loadChunk } from "../../../lib/chunk-reload";
import { METAL_USES, UNSPLIT_METALS } from "../../../../../src/supply-chain/metals/demand";
import { METAL_FLOW_NOTES, METAL_USD } from "../../../../../src/supply-chain/metals/demand-value";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { InfoTip } from "../../../components/ui/InfoTip";

// 6. What it goes into: the end-use Sankey from /metals/market, with the
// element picked in section 01 lit. The chart loads in its own chunk.

const MetalUseSankey = lazy(() => loadChunk(() => import("./MetalUseSankey")));
const HEIGHT = 340;
const SOURCES = [...new Set([...METAL_USES.flatMap((m) => m.shares.flatMap((s) => s.share.sources)), ...Object.values(METAL_USD).flatMap((v) => v?.sources ?? [])])];

export function UsesTeaser({ element, onElement }: { element: MetalId; onElement: (id: MetalId) => void }) {
    const gap = UNSPLIT_METALS.find((u) => u.metal === element);
    return (
        <div className="mt-uses mt-flows">
            <Suspense fallback={<div style={{ height: HEIGHT + 32 }} aria-busy="true" />}>
                <MetalUseSankey selected={element} onSelect={onElement} height={HEIGHT} />
            </Suspense>
            {gap ? <p className="mt-note">{gap.text}</p> : null}
            <div className="mt-uses-more">
                <a href={METAL_MARKET_PATH}>Market size and forecasts →</a>
                <InfoTip label="About the uses of each metal">
                    {METAL_FLOW_NOTES.map((n) => (
                        <span key={n}>{n}</span>
                    ))}
                </InfoTip>
                <FootnoteRef sources={SOURCES} asOf="2024 prices" confidence="modeled" />
                <span className="mk-own">our estimate, 2024 prices</span>
            </div>
        </div>
    );
}
