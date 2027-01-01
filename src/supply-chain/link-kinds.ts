import type { Confidence, SourceId } from "./sourced";

// What a link between two companies is, in one table that the maps, the
// company card, the markdown twins, the API and the docs all read. It holds
// no link data, so the browser and the country link files can import it
// without loading the registry.
//
//   supply       parts or materials that change hands today (the default)
//   investment   money: equity or loans
//   partnership  neither: joint research or a product integration
//   planned      a signed or announced deal with no delivery found yet
//   unconfirmed  samples, prototypes, trials, non-binding offers and reports
//                the companies have not confirmed
//
// Only `supply` counts as supply on the maps and in the coverage gate.

export const LINK_KINDS = [
    "supply",
    "investment",
    "partnership",
    "planned",
    "unconfirmed",
] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

// The heading a kind is listed under on a company card and its twin.
export const LINK_GROUPS = ["supply", "ties", "planned", "unconfirmed"] as const;
export type LinkGroup = (typeof LINK_GROUPS)[number];

export const LINK_GROUP_TITLE: Record<LinkGroup, string> = {
    supply: "Supply links",
    ties: "Investment and partnership",
    planned: "Planned",
    unconfirmed: "Samples or unconfirmed",
};

interface LinkKindInfo {
    label: string;
    group: LinkGroup;
    // One-line definition for the twins and the API.
    means: string;
    // Read from one company's side: it sells (`to`) or buys (`from`).
    to: string;
    from: string;
    // Said of a place on the edge of a map.
    placeTo: string;
    placeFrom: string;
    // Goods that do not flow yet, or may not: drawn with an open arrowhead,
    // tagged in lists and kept out of flow graphs.
    notYet?: true;
}

export const LINK_KIND: Record<LinkKind, LinkKindInfo> = {
    supply: {
        label: "Supply",
        group: "supply",
        means: "parts or materials change hands",
        to: "Supplies",
        from: "Buys from",
        placeTo: "Supplies to",
        placeFrom: "Supplied from",
    },
    investment: {
        label: "Investment",
        group: "ties",
        means: "equity or loans",
        to: "Invests in",
        from: "Funded by",
        placeTo: "Invests in",
        placeFrom: "Invested in from",
    },
    partnership: {
        label: "Partnership",
        group: "ties",
        means: "joint research or a product integration",
        to: "Partners with",
        from: "Partners with",
        placeTo: "Partners with",
        placeFrom: "Partners with",
    },
    planned: {
        label: "Planned",
        group: "planned",
        means: "a signed or announced deal with no delivery found yet, never counted as supply",
        to: "Planned supply to",
        from: "Planned supply from",
        placeTo: "Planned supply to",
        placeFrom: "Planned supply from",
        notYet: true,
    },
    unconfirmed: {
        label: "Samples or unconfirmed",
        group: "unconfirmed",
        means: "samples, prototypes, trials, or reports the companies have not confirmed, never counted as supply",
        to: "Samples or unconfirmed, to",
        from: "Samples or unconfirmed, from",
        placeTo: "Samples or unconfirmed to",
        placeFrom: "Samples or unconfirmed from",
        notYet: true,
    },
};

export const isNotYet = (kind: LinkKind): boolean => LINK_KIND[kind].notYet === true;

// The kinds drawn and listed apart from everything that is under way.
export const NOT_YET_KINDS = LINK_KINDS.filter(isNotYet);

// "supply: parts or materials change hands; investment: ..." for the twins, the
// API and MCP; name some kinds to define only those.
export const kindsDescribed = (kinds: readonly LinkKind[] = LINK_KINDS): string =>
    kinds.map((k) => `${k}: ${LINK_KIND[k].means}`).join("; ");

// " (planned)" after a link in running text; nothing for the other kinds.
export const kindTag = (kind: LinkKind): string =>
    isNotYet(kind) ? ` (${LINK_KIND[kind].label.toLowerCase()})` : "";

export interface SupplyLink {
    from: string;
    to: string;
    what: string;
    sources: SourceId[];
    confidence: Confidence;
    note?: string;
    // YYYY-MM the relationship stopped; absent while it is active.
    ended?: string;
    // Absent means supply.
    kind?: Exclude<LinkKind, "supply">;
}

export const linkKind = (l: SupplyLink): LinkKind => l.kind ?? "supply";
