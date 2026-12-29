import { SOURCES, sourceNumber } from "../../../../src/market";

const LIST_ID = "ma-sources";
const anchor = (n: number) => `ma-source-${n}`;

// The list is folded, so a footnote opens it before the browser jumps there.
function openList() {
    const list = document.getElementById(LIST_ID);
    if (list instanceof HTMLDetailsElement) list.open = true;
}

export function Refs({ ids }: { ids: readonly string[] }) {
    return (
        <sup className="ma-refs">
            {ids.map(sourceNumber).sort((a, b) => a - b).map((n) => (
                <a key={n} href={`#${anchor(n)}`} aria-label={`Source ${n}`} onClick={openList}>
                    {n}
                </a>
            ))}
        </sup>
    );
}

export function SourceList() {
    const all = Object.values(SOURCES);
    return (
        <details className="ma-sources" id={LIST_ID}>
            <summary>
                Sources <span>({all.length})</span>
            </summary>
            <ol>
                {all.map((s, i) => (
                    <li key={s.url} id={anchor(i + 1)}>
                        {s.publisher}: <a href={s.url}>{s.title}</a> <small>{s.asOf}, {s.confidence} confidence</small>
                    </li>
                ))}
            </ol>
        </details>
    );
}
