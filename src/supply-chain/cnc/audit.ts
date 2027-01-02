import { type Citation, licenceErrors } from "../licence";
import { DEMAND, NC_SHARE } from "./demand";
import { CNC_MAKERS } from "./makers";
import { SOURCES } from "./sources";

// Citation audit for /sc/cnc: one record per chart point and per maker.

export function cncErrors(): string[] {
    const citations: Citation[] = [
        ...DEMAND.flatMap((s) =>
            s.points.map((p): Citation => [`cnc ${s.id}@${p.year}`, p.sources]),
        ),
        ["cnc share of output", NC_SHARE.sources],
        ...CNC_MAKERS.map((m): Citation => [`cnc maker ${m.id}`, m.sources]),
    ];
    const used = new Set(citations.flatMap(([, ids]) => ids));
    return [
        ...citations.flatMap(([where, ids]) =>
            ids.length === 0 ? [`${where}: no sources`] : [],
        ),
        ...Object.keys(SOURCES).flatMap((id) =>
            used.has(id) ? [] : [`cnc source "${id}" is not cited`],
        ),
        ...licenceErrors({
            name: "cnc",
            file: "src/supply-chain/cnc/sources.ts",
            sources: Object.entries(SOURCES).map(([id, s]) => ({ id, ...s })),
            citations,
            allowlist: {},
        }),
    ];
}
