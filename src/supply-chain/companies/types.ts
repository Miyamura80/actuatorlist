import type { CountryCode } from "../countries";
import type { SourceId, Sourced } from "../sourced";
import type { Stage } from "../stages";

// The company record and the four industry segments, shared by every file
// under companies/.

export const SEGMENTS = [
    "ree-mining-refining",
    "magnets-motors",
    "gears-screws-bearings",
    "robot-actuator-oem",
] as const;
export type Segment = (typeof SEGMENTS)[number];

export const SEGMENT_LABEL: Record<Segment, string> = {
    "ree-mining-refining": "Rare earth mining & refining",
    "magnets-motors": "Magnets & motors",
    "gears-screws-bearings": "Gears, screws & bearings",
    "robot-actuator-oem": "Robot & actuator makers",
};

// A listed company has a ticker, a subsidiary has a parent (and a ticker when
// it is listed itself), a private company has neither.
export type Ownership =
    | { kind: "listed"; ticker: string; parent?: string }
    | { kind: "private"; ticker?: never; parent?: never }
    | { kind: "state"; ticker?: string; parent?: string }
    | { kind: "subsidiary"; ticker?: string; parent: string };

export interface Company {
    id: string;
    name: string;
    localName?: string;
    // Where the head office is, which can differ from where the company is
    // incorporated. This is the company's flag everywhere on the site; the
    // tests hold it to the country of the company's headquarters site.
    hqCountry: CountryCode;
    stages: Stage[];
    segment: Segment;
    ownership?: Ownership;
    // USD, latest fiscal year
    revenue?: Sourced<number>;
    // fraction 0..1
    grossMargin?: Sourced<number>;
    products?: string[];
    // One short fact the other fields cannot hold, such as a pending sale.
    note?: string;
    url: string;
    // Citations for profile facts (ownership, products, headquarters).
    sources?: SourceId[];
}
