import { useMemo } from "react";
import { formatValue, percent } from "../../../../../src/supply-chain/format";
import { type MetalUse, USE_LABEL } from "../../../../../src/supply-chain/metals/demand";
import { type FlowMetal, METAL_FLOWS, METAL_USD, PRICED_TOTAL, flowMetal } from "../../../../../src/supply-chain/metals/demand-value";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import { type FlowLink, type FlowNode, ValueSankey } from "../../../components/flows/ValueSankey";
import { METAL_COLOR } from "./market-colors";

// Metal to what it is used for, in 2024 dollars. Samarium has no price, so it
// is hatched at a fixed width and never shows an amount.

const usd = (v: number) => formatValue(v, "USD");
const useNode = (u: MetalUse) => `use-${u}`;
const METALS: readonly { id: FlowMetal; element: MetalId; label: string }[] = [
    { id: "ndpr", element: "nd", label: "Nd + Pr" },
    { id: "dy", element: "dy", label: "Dysprosium" },
    { id: "tb", element: "tb", label: "Terbium" },
    { id: "sm", element: "sm", label: "Samarium" },
    { id: "co", element: "co", label: "Cobalt" },
];
const USES = Object.keys(USE_LABEL) as MetalUse[];

// Drawn width of the unpriced metal, in dollars of chart space only.
const UNPRICED_WIDTH = 3e8;

const NODES: FlowNode[] = [
    ...METALS.map((m) => ({ id: m.id, label: m.label, color: METAL_COLOR[m.element], ...(METAL_USD[m.id] ? {} : { tone: "unpriced" as const }) })),
    ...USES.map((u) => ({
        id: useNode(u),
        label: USE_LABEL[u],
        ...(METAL_FLOWS.some((f) => f.use === u && f.usd !== undefined) ? {} : { tone: "unpriced" as const, color: METAL_COLOR.sm }),
    })),
];
const LINKS: FlowLink[] = METAL_FLOWS.map((f) => ({ source: f.metal, target: useNode(f.use), value: f.usd ?? UNPRICED_WIDTH * f.share.value }));

function useText(u: MetalUse): string {
    const flows = METAL_FLOWS.filter((f) => f.use === u);
    const priced = flows.filter((f) => f.usd !== undefined);
    if (priced.length === 0) return `not priced · ${percent(flows[0]?.share.value ?? 0)}`;
    const total = priced.reduce((t, f) => t + (f.usd ?? 0), 0);
    return `${usd(total)} · ${percent(total / PRICED_TOTAL)}`;
}
const TEXT: Record<string, string> = Object.fromEntries([
    ...METALS.map((m) => {
        const v = METAL_USD[m.id]?.value;
        return [m.id, v === undefined ? "not priced" : `${usd(v)} · ${percent(v / PRICED_TOTAL)}`];
    }),
    ...USES.map((u) => [useNode(u), useText(u)]),
]);
const nodeValue = (id: string) => TEXT[id] ?? "";

function linkText(source: string, target: string): string {
    const f = METAL_FLOWS.find((x) => x.metal === source && useNode(x.use) === target);
    return f ? `${f.usd === undefined ? "not priced" : usd(f.usd)} · ${percent(f.share.value)} of it` : "";
}

export default function MetalUseSankey({ selected, onSelect, height = 400 }: { selected?: MetalId | null; onSelect?: (id: MetalId) => void; height?: number }) {
    const controlled = useMemo(() => (selected === undefined ? {} : { selectedId: selected ? flowMetal(selected) : null }), [selected]);
    return (
        <ValueSankey
            nodes={NODES}
            links={LINKS}
            label="Metal sold in 2024, by use"
            headline={usd(PRICED_TOTAL)}
            nodeValue={nodeValue}
            linkText={linkText}
            orientation="horizontal"
            height={height}
            onSelectNode={(id) => {
                const m = METALS.find((x) => x.id === id);
                if (m) onSelect?.(m.element);
            }}
            {...controlled}
        />
    );
}
