import { useState } from "react";

export interface RankItem {
    id: string;
    name: string;
    value: number;
    display: string;
}

interface Props {
    items: RankItem[];
    onSelect: (id: string) => void;
    // Rows shown before "Show all".
    n?: number;
    // Values spanning orders of magnitude (robot prices) mark a position on a
    // log rule; a bar length would misstate the ratio.
    log?: boolean;
}

// Share of the track, in percent. Log scales leave a quarter decade below the
// smallest value so its dot stays off the edge.
export function rankShare(value: number, values: number[], log: boolean): number {
    const max = Math.max(...values);
    if (max <= 0) return 0;
    if (!log) return Math.max(0.5, (value / max) * 100);
    const lo = Math.log10(Math.min(...values)) - 0.25;
    return ((Math.log10(value) - lo) / (Math.log10(max) - lo)) * 100;
}

// A ranked list: name, value and a thin bar per row. The first row is the
// answer, so CSS lights it and leaves the field graphite.
export function RankList({ items, onSelect, n = 8, log = false }: Props) {
    const [open, setOpen] = useState(false);
    const values = items.map((i) => i.value);
    const shown = open ? items : items.slice(0, n);
    return (
        <>
            <ol className="rank-list">
                {shown.map((it) => (
                    <li key={it.id}>
                        <button type="button" className="rank-row" title={it.name} onClick={() => onSelect(it.id)}>
                            <span className="rank-name">{it.name}</span>
                            <span className="rank-value">{it.display}</span>
                            <span className="rank-track" data-log={log} aria-hidden="true">
                                <i style={log ? { left: `${rankShare(it.value, values, true)}%` } : { width: `${rankShare(it.value, values, false)}%` }} />
                            </span>
                        </button>
                    </li>
                ))}
            </ol>
            {items.length > n && (
                <button type="button" className="topn-more" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                    {open ? "Show fewer" : `Show all ${items.length}`}
                </button>
            )}
        </>
    );
}
