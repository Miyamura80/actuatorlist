import { useMemo } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { METAL_TONNES_2024, type MetalUse, USE_LABEL } from "../../../../../src/supply-chain/metals/demand";
import { FLOW_TOTAL, type FlowMetal, METAL_FLOWS, METAL_USD, type Metric, flowMetal } from "../../../../../src/supply-chain/metals/demand-value";
import type { MetalId } from "../../../../../src/supply-chain/metals/elements";
import { type FlowLink, type FlowNode, ValueSankey } from "../../../components/flows/ValueSankey";
import { METAL_COLOR } from "./market-colors";
import { amountText } from "./metric";

// Metal to what it is used for in 2024. Samarium has no price or tonnage, so
// it is hatched at a fixed width and never shows an amount.

const useNode = (u: MetalUse) => `use-${u}`;
const METALS: readonly { id: FlowMetal; element: MetalId; label: string }[] = [
    { id: "ndpr", element: "nd", label: "Nd + Pr" },
    { id: "dy", element: "dy", label: "Dysprosium" },
    { id: "tb", element: "tb", label: "Terbium" },
    { id: "sm", element: "sm", label: "Samarium" },
    { id: "co", element: "co", label: "Cobalt" },
];
const USES = Object.keys(USE_LABEL) as MetalUse[];

// Drawn width of the unpriced metal, as a part of the chart only.
const UNPRICED_PART = 0.023;

const NODES: FlowNode[] = [
    ...METALS.map((m) => ({ id: m.id, label: m.label, color: METAL_COLOR[m.element], ...(METAL_USD[m.id] ? {} : { tone: "unpriced" as const }) })),
    ...USES.map((u) => ({
        id: useNode(u),
        label: USE_LABEL[u],
        ...(METAL_FLOWS.some((f) => f.use === u && f.usd !== undefined) ? {} : { tone: "unpriced" as const, color: METAL_COLOR.sm }),
    })),
];
const missing = (metric: Metric) => (metric === "usd" ? "not priced" : "not published");

function chart(metric: Metric) {
    const total = FLOW_TOTAL[metric];
    const withPart = (v: number) => `${amountText(metric, v)} · ${v / total < 0.005 ? "<1%" : percent(v / total)}`;
    const text = new Map<string, string>(METALS.map((m) => {
        const v = metric === "usd" ? METAL_USD[m.id]?.value : METAL_TONNES_2024[m.id]?.value;
        return [m.id, v === undefined ? missing(metric) : withPart(v)];
    }));
    for (const u of USES) {
        const flows = METAL_FLOWS.filter((f) => f.use === u);
        const known = flows.filter((f) => f[metric] !== undefined);
        text.set(useNode(u), known.length > 0 ? withPart(known.reduce((t, f) => t + (f[metric] ?? 0), 0)) : missing(metric));
    }
    const links: FlowLink[] = METAL_FLOWS.map((f) => ({ source: f.metal, target: useNode(f.use), value: f[metric] ?? UNPRICED_PART * total * f.share.value }));
    return { links, headline: amountText(metric, total), nodeValue: (id: string) => text.get(id) ?? "" };
}
const CHART: Record<Metric, ReturnType<typeof chart>> = { usd: chart("usd"), t: chart("t") };

function linkText(metric: Metric, source: string, target: string): string {
    const f = METAL_FLOWS.find((x) => x.metal === source && useNode(x.use) === target);
    if (!f) return "";
    const v = f[metric];
    return `${v === undefined ? missing(metric) : amountText(metric, v)} · ${percent(f.share.value)} of it`;
}

export default function MetalUseSankey({ metric = "usd", selected, onSelect, height = 400 }: { metric?: Metric; selected?: MetalId | null; onSelect?: (id: MetalId) => void; height?: number }) {
    const controlled = useMemo(() => (selected === undefined ? {} : { selectedId: selected ? flowMetal(selected) : null }), [selected]);
    return (
        <ValueSankey
            nodes={NODES}
            links={CHART[metric].links}
            label="Metal sold in 2024, by use"
            unit={metric === "usd" ? "USD" : "t"}
            headline={CHART[metric].headline}
            nodeValue={CHART[metric].nodeValue}
            linkText={(s, t) => linkText(metric, s, t)}
            keepOrder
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
