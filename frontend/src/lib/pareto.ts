// Whether q makes p redundant: it costs no more, scores no worse, and is
// strictly better on one of the two.
export function beats<T>(q: T, p: T, cost: (p: T) => number, score: (p: T) => number): boolean {
    const [qc, qs, pc, ps] = [cost(q), score(q), cost(p), score(p)];
    return qc <= pc && qs >= ps && (qc < pc || qs > ps);
}

// Upper-left Pareto frontier shared by the scatters: a point is on it when
// nothing else beats it.
export function paretoFront<T>(pts: T[], cost: (p: T) => number, score: (p: T) => number): boolean[] {
    return pts.map((p) => !pts.some((q) => beats(q, p, cost, score)));
}

// SVG path through the frontier points, left to right.
export function frontierPath(pts: { x: number; y: number }[]): string {
    return [...pts]
        .sort((a, b) => a.x - b.x)
        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(" ");
}
