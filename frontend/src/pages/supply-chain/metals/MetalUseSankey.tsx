import { useMemo } from "react";
import { percent } from "../../../../../src/supply-chain/format";
import { METAL_USES, type MetalUse, USE_LABEL } from "../../../../../src/supply-chain/metals/demand";
import { type MetalId, getMetal } from "../../../../../src/supply-chain/metals/elements";
import { type FlowLink, type FlowNode, ValueSankey } from "../../../components/flows/ValueSankey";
import { METAL_COLOR } from "./market-colors";

// Metal to what it is used for, every metal drawn at the same size so cobalt
// (hundreds of kilotonnes) does not hide terbium (hundreds of tonnes).

const useNode = (u: MetalUse) => `use-${u}`;

const NODES: FlowNode[] = [
    ...METAL_USES.map((m) => ({ id: m.metal, label: getMetal(m.metal)?.name ?? m.metal, color: METAL_COLOR[m.metal] })),
    ...(Object.keys(USE_LABEL) as MetalUse[]).map((u) => ({ id: useNode(u), label: USE_LABEL[u] })),
];
const LINKS: FlowLink[] = METAL_USES.flatMap((m) => m.shares.map((s) => ({ source: m.metal, target: useNode(s.use), value: s.share.value })));

// A use collects shares of different metals, so it lists them instead of a sum.
const INTO: Record<string, string> = Object.fromEntries(
    (Object.keys(USE_LABEL) as MetalUse[]).map((u) => [
        useNode(u),
        METAL_USES.flatMap((m) => m.shares.filter((s) => s.use === u).map((s) => `${getMetal(m.metal)?.symbol} ${percent(s.share.value)}`)).join(" · "),
    ]),
);
const nodeValue = (id: string) => INTO[id] ?? "";

export default function MetalUseSankey({ selected, onSelect, height = 380 }: { selected?: MetalId | null; onSelect?: (id: MetalId) => void; height?: number }) {
    const controlled = useMemo(() => (selected === undefined ? {} : { selectedId: selected }), [selected]);
    return (
        <ValueSankey
            nodes={NODES}
            links={LINKS}
            label="Share of each metal by use"
            headline={null}
            nodeValue={nodeValue}
            orientation="horizontal"
            height={height}
            onSelectNode={(id) => {
                const m = getMetal(id);
                if (m) onSelect?.(m.id);
            }}
            {...controlled}
        />
    );
}
