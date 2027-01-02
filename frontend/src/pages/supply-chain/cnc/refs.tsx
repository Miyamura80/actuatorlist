import { CNC_READ_NOTE, type CncSourceId, SOURCES, sourceNumber } from "../../../../../src/supply-chain/cnc";
import { Fold } from "../../../components/ui/Fold";

const anchor = (n: number) => `cnc-source-${n}`;

// The list is folded, so a footnote opens it before the browser jumps there.
function openList(n: number) {
    const fold = document.getElementById(anchor(n))?.closest("details");
    if (fold) fold.open = true;
}

export function Refs({ ids }: { ids: readonly CncSourceId[] }) {
    return <sup className="cnc-refs">
        {ids.map(sourceNumber).map((n) => <a key={n} href={`#${anchor(n)}`} aria-label={`Source ${n}`} onClick={() => openList(n)}>{n}</a>)}
    </sup>;
}

export function SourceList() {
    const all = Object.values(SOURCES);
    return <Fold title="Sources" count={all.length} className="cnc-sources">
        <p>{CNC_READ_NOTE}</p>
        <ol>
            {all.map((s, i) => <li key={s.url} id={anchor(i + 1)}>{s.publisher}: <a href={s.url}>{s.title}</a> <small>{s.asOf}</small></li>)}
        </ol>
    </Fold>;
}
