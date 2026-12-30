// What the /investors link-preview card shows, derived from the live data (see
// startups-card.ts): each fund's strongest bet, sideline funds first.

import {
    FUNDS,
    KINDS,
    KIND_LABEL,
    type Tier,
    sidelineFunds,
    tierOf,
} from "./investors";

const ORDER: Tier[] = ["none", ...KINDS];

export function investorsCard() {
    return {
        out: sidelineFunds().length,
        total: FUNDS.length,
        tiers: ORDER.map((tier) => ({
            tier,
            label: KIND_LABEL[tier],
            funds: FUNDS.filter((f) => tierOf(f) === tier)
                .map((f) => f.name)
                .sort((a, b) => a.localeCompare(b)),
        })),
    };
}
