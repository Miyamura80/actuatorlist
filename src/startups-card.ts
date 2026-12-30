// What the /startups link-preview card shows, derived from the live data. The
// image is rendered from this by frontend/scripts/og-cards/render.tsx; a test
// compares it with the copy saved at the last render, so a data change that
// alters the card fails until the card is rendered again.

import { STARTUPS, type Startup, formatMetric } from "./startups";

// Companies that get their own tile. The rest share one, or link previews
// (often 500px wide) would carry labels too small to read.
const NAMED = 6;

function total(list: readonly Startup[]): { raisedUsd: number; text: string } {
    const raisedUsd = list.reduce((sum, s) => sum + (s.raisedUsd ?? 0), 0);
    const floor = list.some((s) => s.raisedIsFloor || s.raisedUsd === null);
    return { raisedUsd, text: formatMetric("raisedUsd", raisedUsd || null, floor) };
}

export function startupsCard(startups: readonly Startup[] = STARTUPS) {
    const ranked = [...startups].sort(
        (a, b) => (b.raisedUsd ?? 0) - (a.raisedUsd ?? 0),
    );
    const named = ranked.slice(0, NAMED).filter((s) => s.raisedUsd !== null);
    const rest = ranked.slice(named.length);
    return {
        count: startups.length,
        raised: total(startups).text,
        named: named.map((s) => ({
            name: s.name,
            raisedUsd: s.raisedUsd ?? 0,
            text: formatMetric("raisedUsd", s.raisedUsd, s.raisedIsFloor),
        })),
        rest: {
            count: rest.length,
            undisclosed: rest.filter((s) => s.raisedUsd === null).length,
            ...total(rest),
        },
    };
}
