import { type Citation, licenceErrors } from "../supply-chain/licence";
import { MARKET_CHARTS } from "./charts";
import { FACTS } from "./facts";
import { FLOW_VIEWS } from "./flows";
import { MARKET_FACTS_ALLOWLIST, SOURCES } from "./sources";
import { MARKET_SPLITS } from "./splits";

// Citation audit for /market: one record per published chart point and per
// single fact. Our own estimates are built from those records, so they are
// checked for known sources but add no record of their own.

export function marketCitations(): Citation[] {
    return [
        ...MARKET_CHARTS.flatMap((c) =>
            c.series
                .filter((s) => !s.own)
                .flatMap((s) =>
                    s.points.map(
                        (p): Citation => [
                            `market ${c.id}/${s.id}@${p.year}`,
                            s.sources,
                        ],
                    ),
                ),
        ),
        ...Object.entries(FACTS).map(
            ([id, f]): Citation => [`market fact ${id}`, f.sources],
        ),
    ];
}

export function marketLicenceErrors(): string[] {
    const citations = marketCitations();
    const estimates: Citation[] = [
        ...MARKET_CHARTS.flatMap((c) =>
            c.series
                .filter((s) => s.own)
                .map((s): Citation => [`market ${c.id}/${s.id}`, s.sources]),
        ),
        ...FLOW_VIEWS.flatMap((v) =>
            v.inputs.map(
                (i): Citation => [
                    `market ${v.id}/${i.robot}`,
                    [...i.sources, ...i.price.sources],
                ],
            ),
        ),
        ...MARKET_SPLITS.map((s): Citation => [`market split ${s.id}`, s.sources]),
    ];
    const all = [...citations, ...estimates];
    const used = new Set(all.flatMap(([, ids]) => ids));
    return [
        ...all.flatMap(([where, ids]) =>
            ids.length === 0 ? [`${where}: no sources`] : [],
        ),
        ...Object.keys(SOURCES)
            .filter((id) => !used.has(id))
            .map(
                (id) =>
                    `market source "${id}" is not cited; remove it from src/market/sources.ts`,
            ),
        ...licenceErrors({
            name: "market",
            file: "src/market/sources.ts",
            sources: Object.entries(SOURCES).map(([id, s]) => ({ id, ...s })),
            citations,
            allowlist: MARKET_FACTS_ALLOWLIST,
        }),
    ];
}
