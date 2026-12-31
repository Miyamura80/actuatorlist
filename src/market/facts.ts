import type { MarketSourceId } from "./sources";

// Single cited numbers behind the /market estimates and treemaps. Each is one
// record in the citation audit.

export interface MarketFact {
    value: number;
    unit: string;
    label: string;
    sources: readonly MarketSourceId[];
    note?: string;
}

const fact = (
    value: number,
    unit: string,
    label: string,
    source: MarketSourceId,
    note?: string,
): MarketFact => ({ value, unit, label, sources: [source], ...(note ? { note } : {}) });

export const FACTS = {
    industrialRobotValue: fact(
        18.6e9,
        "USD",
        "Value of industrial robots installed in 2025",
        "ifr-industrial-2026",
        "Whole robots, not their actuators.",
    ),
    cobots2025: fact(
        66_000,
        "units",
        "Cobots installed in 2025",
        "insidedeeptech-ifr",
        "IFR figure; part of the industrial robot count.",
    ),
    cobotGrowth: fact(
        0.173,
        "fraction per year",
        "Growth in cobot shipments per year, 2025 to 2030, forecast",
        "interact-cobots-2026",
        "Interact Analysis. We apply it to IFR's 2025 count; its own count starts lower and reaches about 129,000 in 2030.",
    ),
    cobotsChina2030: fact(
        190_000,
        "units",
        "Cobots sold in China in 2030, forecast",
        "ggii-cobots-2025",
        "GGII, over 190,000. Not used in the estimate; shows ours may lean low.",
    ),
    armsInteract2030: fact(
        761_303,
        "units",
        "Industrial robots shipped in 2030, Interact Analysis forecast",
        "interact-robots-2026",
        "Starts from about 550,000 in 2025, below IFR's count.",
    ),
    armsAbi2030: fact(
        649_000,
        "units",
        "Industrial robots shipped in 2030, ABI Research forecast",
        "abi-robots-2025",
        "Made in early 2025 from a lower base than the others, so it may lean low.",
    ),
    mobile2025: fact(
        117_000,
        "units",
        "Transport and logistics robots sold in 2025",
        "ifr-service-2026",
        "IFR's sample of professional service robots, not scaled up to the whole market.",
    ),
    quadrupeds2025: fact(
        46_000,
        "units",
        "Quadrupeds shipped in 2025",
        "36kr-quadrupeds",
        "Counterpoint. The lower of the two counts we found.",
    ),
    quadrupeds2025Idc: fact(
        58_000,
        "units",
        "Quadrupeds shipped in 2025, IDC",
        "36kr-quadrupeds",
        "Not used in the estimate; shows the spread.",
    ),
    quadrupedsFirstHalf2025: fact(
        14_800,
        "units",
        "Quadrupeds shipped, January to June 2025",
        "sag-quadruped-2026",
        "Smart Analytics Global. Half a year: compare only with another first half.",
    ),
    quadrupedsFirstHalf2026: fact(
        26_000,
        "units",
        "Quadrupeds shipped, January to June 2026",
        "sag-quadruped-2026",
        "Smart Analytics Global. Half a year: compare only with another first half.",
    ),
    quadrupeds2030: fact(
        500_000,
        "units",
        "Quadrupeds shipped in 2030, forecast",
        "sag-quadruped-2026",
        "Smart Analytics Global, about 500,000. Its 2025 and 2026 counts run below Counterpoint's.",
    ),
    humanoidsFullSize2025: fact(
        6_900,
        "units",
        "Full-size humanoids sold in 2025",
        "ifr-service-2026",
        "IFR counts only robots over 140 cm, so it sits below Omdia's 13,318.",
    ),
    humanoidsInstalled2025: fact(
        16_000,
        "units",
        "Humanoids installed in 2025, Counterpoint",
        "counterpoint-humanoid-2025",
        "Installed, not shipped, so not on the shipments chart.",
    ),
    humanoidsFirstHalf2025: fact(
        5_100,
        "units",
        "Humanoids shipped, January to June 2025",
        "sag-humanoid-2026",
        "Smart Analytics Global, bipedal and wheeled. Half a year: compare only with another first half.",
    ),
    humanoidsFirstHalf2026: fact(
        19_100,
        "units",
        "Humanoids shipped, January to June 2026",
        "sag-humanoid-2026",
        "Smart Analytics Global, bipedal and wheeled. Half a year: compare only with another first half.",
    ),
    armGearedJoints: fact(
        3,
        "RV joints",
        "RV gear joints in a six-axis arm",
        "evst-arm-anatomy",
        "The other three joints use strain-wave gears.",
    ),
    cobotJoints: fact(
        6,
        "strain-wave joints",
        "Strain-wave joints in a cobot",
        "evst-arm-anatomy",
        "All axes strain-wave; six joints assumed, as in a standard arm.",
    ),
    mobileDrives: fact(
        2,
        "drives",
        "Driven wheels on a mobile robot",
        "hkt-differential-drive",
        "Differential drive, which the source calls the default for mobile robots.",
    ),
    humanoidPartsCost2030: fact(
        17_000,
        "USD",
        "Parts cost of a China-built humanoid in 2030",
        "bofa-physical-ai",
        'Bank of America says "below" this, so estimates using it lean high.',
    ),
    humanoidActuatorShare2030: fact(
        0.51,
        "fraction",
        "Actuators in that parts cost",
        "bofa-physical-ai",
        "Linear 27% plus rotary 24%. Hands are a separate 19% and are left out.",
    ),
    china2025: fact(354_226, "units", "China", "ifr-industrial-2026"),
    asia2025: fact(457_315, "units", "Asia", "ifr-industrial-2026"),
    europe2025: fact(73_054, "units", "Europe", "ifr-industrial-2026"),
    us2025: fact(38_428, "units", "United States", "ifr-industrial-2026"),
    americas2025: fact(57_044, "units", "Americas", "ifr-industrial-2026"),
    electronics2025: fact(142_235, "units", "Electronics", "insidedeeptech-ifr"),
    automotive2025: fact(138_429, "units", "Automotive", "insidedeeptech-ifr"),
    metal2025: fact(108_571, "units", "Metal and machinery", "insidedeeptech-ifr"),
} as const satisfies Record<string, MarketFact>;
