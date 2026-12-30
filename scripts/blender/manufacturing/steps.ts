// Writes steps.json: every step on /manufacturing with its key numbers and where each comes from.
//     bun scripts/blender/manufacturing/steps.ts
import {
    PROCESS_CHAINS,
    PROCESS_SHARES,
    orderedSteps,
} from "../../../src/supply-chain/processes";
import { SOURCES, type SourceRef } from "../../../src/supply-chain/sources";

const WORDS: Record<string, string> = {
    reported: "Reported",
    estimated: "Estimated",
    modeled: "Modeled",
};
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
const unit = (u?: string) => (!u ? "" : /^[%°]$/.test(u) ? u : ` ${u}`);
const source = (id: string) => {
    const s = SOURCES.find((x) => x.id === id) as SourceRef;
    return { id, publisher: s.publisher, title: s.title, url: s.url };
};

const steps = Object.fromEntries(
    PROCESS_CHAINS.flatMap((chain) =>
        orderedSteps(chain).map((step) => [
            step.id,
            {
                chain: chain.id,
                cluster: step.cluster,
                label: step.label,
                keys: step.keyNumbers.map(({ label, value: v }) => ({
                    label,
                    value: `${v.range ? `${num(v.range[0])} to ${num(v.range[1])}` : num(v.value)}${unit(v.unit)}`,
                    status: WORDS[v.confidence],
                    year: v.asOf,
                    by: source(v.sources[0] ?? "").publisher,
                })),
                sources: [
                    ...new Set([
                        ...step.sources,
                        ...step.keyNumbers.flatMap((k) => k.value.sources),
                    ]),
                ].map(source),
            },
        ]),
    ),
);
const shares = Object.fromEntries(
    Object.entries(PROCESS_SHARES).map(([id, s]) => [
        id,
        {
            ...s,
            status: WORDS[s.confidence],
            by: s.sources.map((x) => source(x).publisher),
        },
    ]),
);
await Bun.write(
    new URL("steps.json", import.meta.url),
    `${JSON.stringify({ steps, shares }, null, 1)}\n`,
);
