// What the /startups link-preview card shows, derived from the live data. The
// image is rendered from this by frontend/scripts/og-cards/render.tsx; a test
// compares it with the copy saved at the last render, so a data change that
// alters the card fails until the card is rendered again.

import { STARTUPS, type Startup } from "./startups";

// Companies that get their own tile. The rest share one, or link previews
// (often 500px wide) would carry labels too small to read.
const NAMED = 6;

// No counts or amounts: apps keep a shared link's image for good. `raisedUsd`
// only sizes the tiles.
export function startupsCard(startups: readonly Startup[] = STARTUPS) {
    const ranked = [...startups].sort(
        (a, b) => (b.raisedUsd ?? 0) - (a.raisedUsd ?? 0),
    );
    const named = ranked.slice(0, NAMED).filter((s) => s.raisedUsd !== null);
    const rest = ranked.slice(named.length);
    return {
        named: named.map((s) => ({ name: s.name, raisedUsd: s.raisedUsd ?? 0 })),
        restUsd: rest.reduce((sum, s) => sum + (s.raisedUsd ?? 0), 0),
    };
}
