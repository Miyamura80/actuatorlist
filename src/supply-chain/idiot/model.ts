import {
    BOM_CASES,
    type BomCase,
    type BomNode,
    flatten,
    marginCapture,
    nodeMetrics,
} from "../bom";
import type { BomSlug } from "../bom/path";
import type { Confidence, SourceId, Sourced } from "../sourced";
import {
    CAR_MOTOR,
    CUP,
    type LossId,
    MAGNET_2009,
    MAGNET_MIX,
    MAGNET_SET_2008,
    METAL_2004,
    METAL_LOSSES,
    RING_ROLLED_LOST,
} from "./data";

// The sums behind /idiot. Prices, metal content and gross profit come from
// the /bom metrics, so the two pages cannot disagree.

// ---- What each dollar of a joint's price pays for ------------------------
//
//   metal    raw material inside, at the /bom month
//   lost     metal bought and then cut away: waste we can count
//   chips    bought-in chips and connectors with a price: real work, with
//            next to no metal in it
//   profit   gross profit of the makers /bom can name or stand in for
//   unknown  the rest: labour, machines, energy, scrapped parts and margins
//            nobody publishes. Real work and hidden waste, not separable.

export const BANDS = ["metal", "lost", "profit", "chips", "unknown"] as const;
export type Band = (typeof BANDS)[number];

export const BAND_LABEL: Record<Band, string> = {
    metal: "Metal in the joint",
    lost: "Metal cut away",
    chips: "Chips and connectors",
    profit: "Profit",
    unknown: "Nobody publishes this",
};

export const BAND_KIND: Record<Band, string> = {
    metal: "Material",
    lost: "Waste",
    chips: "Real work",
    profit: "Not waste, not work",
    unknown: "Not known",
};

// How a /bom part throws metal away, read from its usual making route there.
// Copper wire, circuit boards, forged bearing rings, screws, springs and pressed powder gears have
// no published loss we could open, so none is counted for them.
export function lossOfPart(node: BomNode): LossId | undefined {
    if (node.id === "flexspline") return "cup";
    if (/-magnet$/.test(node.id)) return "magnet";
    const route = node.route ?? [];
    // The turned-ring rate is for rings cut from bar or tube. Forged rings that
    // are then turned have no rate of their own, so they count none.
    if (route.some((step) => /^Fit (balls|crossed rollers)$/.test(step)))
        return /^(Cut|Turn)/.test(route[0] ?? "") ? "bearing" : undefined;
    if (route.some((step) => /^Stamp( sheets)?$/.test(step)))
        return route.includes("Harden") ? undefined : "stamped";
    if (route[0] === "Die-cast") return "cast";
    if (/^(Cut bar|Cut tube|Turn|CNC machine|Extrude|Forge ring)$/.test(route[0] ?? ""))
        return "machined";
    return undefined;
}

const lossById = new Map(METAL_LOSSES.map((l) => [l.id, l.lost]));

// Metal bought for one unit of metal that ends up in the part, less that unit.
const extra = (lost: number) => lost / (1 - lost);

// Plain names for the four joints.
const JOINT_LABEL: Record<BomSlug, string> = {
    "optimus-linear": "Tesla Optimus linear",
    "unitree-qdd": "Unitree joint motor",
    "harmonic-frameless": "Robot arm joint",
    "xiaomi-cybergear": "Xiaomi CyberGear",
};

export interface JointMoney {
    slug: BomSlug;
    name: string;
    // Two or three plain words.
    label: string;
    price: Sourced<number>;
    volume: string;
    metalMonth: string;
    index: number;
    // US$, adding up to the price.
    bands: Record<Band, number>;
    // Low and high of the metal cut away.
    lostRange: [number, number];
    // Whether /bom has any gross margin for this joint.
    profitKnown: boolean;
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function lostMetal(c: BomCase): [low: number, mid: number, high: number] {
    const metrics = nodeMetrics(c);
    const totals: [number, number, number] = [0, 0, 0];
    for (const { node } of flatten(c.root)) {
        const id = node.kind === "component" ? lossOfPart(node) : undefined;
        const lost = id && lossById.get(id);
        const m = metrics.get(node.id);
        if (!lost || !m) continue;
        const [low, high] = lost.range ?? [lost.value, lost.value];
        [low, lost.value, high].forEach((share, i) => {
            totals[i] = (totals[i] ?? 0) + m.raw * m.count * extra(share);
        });
    }
    return totals;
}

// Bought-in parts /bom prices one by one, less the bit of metal in them.
function chipMoney(c: BomCase): number {
    const metrics = nodeMetrics(c);
    return sum(
        flatten(c.root)
            .filter(({ node }) => node.kind === "component" && node.unitCost)
            .map(({ node, count }) => {
                const m = metrics.get(node.id);
                return m?.cost ? Math.max(0, m.cost - m.raw) * count : 0;
            }),
    );
}

export function jointMoney(c: BomCase): JointMoney {
    const capture = marginCapture(c);
    const [low, lost, high] = lostMetal(c);
    const chips = chipMoney(c);
    const profit = sum(
        capture.tiers.filter((t) => !t.isMaterial).map((t) => t.grossProfit),
    );
    const price = c.price.value;
    return {
        slug: c.slug,
        name: c.name,
        label: JOINT_LABEL[c.slug],
        price: c.price,
        volume: c.volumeAssumption,
        metalMonth: c.month,
        index: price / capture.raw,
        bands: {
            metal: capture.raw,
            lost,
            chips,
            profit,
            unknown: price - capture.raw - lost - chips - profit,
        },
        lostRange: [low, high],
        profitKnown: profit > 0,
    };
}

// Cheapest first.
export const JOINTS: readonly JointMoney[] = BOM_CASES.map(jointMoney).sort(
    (a, b) => a.price.value - b.price.value,
);

// ---- Per dollar of metal: joints beside goods made of the same metals ----

// US$ of metal in the 2004 Prius motor at 2004 prices. Our estimate: the
// magnet grade is taken from a later car motor study, and laminations and
// shaft are priced as plain steel bar.
const LB_PER_KG = 2.20462;
export function carMotorMetal(): number {
    const magnetKg = CAR_MOTOR.magnetLb.value / LB_PER_KG;
    const m = METAL_2004;
    const mix = MAGNET_MIX;
    const iron = 1 - mix.neodymium.value - mix.dysprosium.value - mix.cobalt.value;
    const magnetPerKg =
        mix.neodymium.value * m.neodymium.value +
        mix.dysprosium.value * m.dysprosium.value +
        mix.cobalt.value * m.cobalt.value * LB_PER_KG +
        iron * m.steel.value * LB_PER_KG;
    return (
        magnetKg * magnetPerKg +
        CAR_MOTOR.steelLb.value * m.steel.value +
        CAR_MOTOR.copperLb.value * m.copper.value +
        CAR_MOTOR.housingLb.value * m.aluminium.value
    );
}

export interface Compared {
    id: string;
    label: string;
    index: number;
    // Year of the price, and how many are made at once.
    year: string;
    volume: string;
    // Robot joint, or something else made of the same metals.
    joint: boolean;
    price: number;
    metal: number;
    confidence: Confidence;
    sources: SourceId[];
    note: string;
}

const other = (c: Omit<Compared, "index" | "joint" | "confidence">): Compared => ({
    ...c,
    index: c.price / c.metal,
    joint: false,
    confidence: "modeled",
});

const JOINT_VOLUME: Record<BomSlug, string> = {
    "optimus-linear": "Volume not stated",
    "unitree-qdd": "Shop price for one",
    "harmonic-frameless": "Reseller price for one",
    "xiaomi-cybergear": "Launch price for one",
};

export const COMPARED: readonly Compared[] = [
    other({
        id: "magnet",
        label: "Motor magnet",
        year: "2009",
        volume: "Per kilogram",
        price: MAGNET_2009.price.value,
        metal: MAGNET_2009.raw.value,
        sources: MAGNET_2009.price.sources,
        note: "Sintered 38UH magnet, before cutting to shape. Metal and price are from the same month.",
    }),
    other({
        id: "magnet-set",
        label: "Car motor magnets",
        year: "2008",
        volume: "200,000 sets a year",
        price: MAGNET_SET_2008.cutPrice.value,
        metal: MAGNET_SET_2008.cutRaw.value,
        sources: MAGNET_SET_2008.cutPrice.sources,
        note: "36 finished pieces for one motor: supplier quote over the metal in them.",
    }),
    other({
        id: "car-motor",
        label: "Toyota Prius motor",
        year: "2004",
        volume: "Large motor plant",
        price: CAR_MOTOR.price.value,
        metal: carMotorMetal(),
        sources: [
            ...CAR_MOTOR.price.sources,
            "usgs-metal-prices-2010",
            ...MAGNET_MIX.neodymium.sources,
        ],
        note: "50 kW. A cost study's price over our sum of its metal at 2004 prices.",
    }),
    ...JOINTS.map(
        (j): Compared => ({
            id: j.slug,
            label: j.label,
            index: j.index,
            year: j.price.asOf.slice(0, 4),
            volume: JOINT_VOLUME[j.slug],
            joint: true,
            price: j.price.value,
            metal: j.bands.metal,
            confidence: "modeled",
            sources: j.price.sources,
            note: `Price from ${j.price.asOf}, metal at ${j.metalMonth} prices, as on the bill of materials page.`,
        }),
    ),
].sort((a, b) => a.index - b.index);

// ---- Priced parts inside the joints --------------------------------------

export interface PartIndex {
    slug: BomSlug;
    nodeId: string;
    label: string;
    // What it does, for a reader who has never met one.
    plain: string;
    joint: string;
    cost: number;
    metal: number;
    index: number;
}

const PLAIN: Readonly<Record<string, string | undefined>> = {
    "strain-wave-gear": "Slows the motor with a thin, bending steel cup",
    "roller-screw": "Turns spin into push, on threaded rollers",
    "force-sensor": "Feels how hard the joint pushes",
    "frameless-motor": "Copper, magnets and stamped steel",
};

// Two joints have a priced motor, so each is named after its joint.
const MOTOR_LABEL: Partial<Record<BomSlug, string>> = {
    "optimus-linear": "Optimus motor",
    "harmonic-frameless": "Robot arm motor",
};

// Parts with a cost of their own on /bom, worst first. Mixed bundles
// ("Bearings, sensor and housing") are left out: they are not one part.
export const PARTS: readonly PartIndex[] = BOM_CASES.flatMap((c) => {
    const metrics = nodeMetrics(c);
    return (c.root.children ?? []).flatMap((node) => {
        const m = metrics.get(node.id);
        const plain = PLAIN[node.id];
        if (!m?.cost || !m.idiot || !plain) return [];
        return [
            {
                slug: c.slug,
                nodeId: node.id,
                label:
                    node.id === "frameless-motor"
                        ? (MOTOR_LABEL[c.slug] ?? "Motor")
                        : node.label,
                plain,
                joint: JOINT_LABEL[c.slug],
                cost: m.cost,
                metal: m.raw,
                index: m.idiot,
            },
        ];
    });
}).sort((a, b) => b.index - a.index);

// ---- Every step, ore to installed joint -----------------------------------

export interface ChainStep {
    id: string;
    label: string;
    // "1 kg of magnet, 2009"
    scope: string;
    asOf: string;
    from: number;
    to: number;
    sources: SourceId[];
    confidence: Confidence;
}

export interface ChainGap {
    id: string;
    label: string;
    why: string;
}

const MAGNET_SCOPE = "1 kg of magnet, 2009";
const alloyed = MAGNET_2009.raw.value + MAGNET_2009.alloying.value;
const magnetStep = (
    id: string,
    label: string,
    from: number,
    to: number,
): ChainStep => ({
    id,
    label,
    scope: MAGNET_SCOPE,
    asOf: MAGNET_2009.price.asOf,
    from,
    to,
    sources: MAGNET_2009.raw.sources,
    confidence: "estimated",
});

function optimusAssembly(): ChainStep[] {
    const c = BOM_CASES.find((x) => x.slug === "optimus-linear");
    if (!c) return [];
    const metrics = nodeMetrics(c);
    const parts = sum((c.root.children ?? []).map((n) => metrics.get(n.id)?.cost ?? 0));
    return [
        {
            id: "assembly",
            label: "Assemble and sell the joint",
            scope: `${JOINT_LABEL[c.slug]}, ${partYear(c.slug)}`,
            asOf: c.price.asOf,
            from: parts,
            to: c.price.value,
            sources: c.price.sources,
            confidence: "modeled",
        },
    ];
}

const priceDate = (slug: BomSlug) =>
    BOM_CASES.find((c) => c.slug === slug)?.price.asOf ?? "";
const partYear = (slug: BomSlug) => priceDate(slug).slice(0, 4);
const partSources = (p: PartIndex): SourceId[] =>
    BOM_CASES.find((c) => c.slug === p.slug)?.root.children?.find(
        (n) => n.id === p.nodeId,
    )?.unitCost?.sources ?? [];

export const CHAIN_STEPS: readonly ChainStep[] = [
    magnetStep(
        "alloy",
        "Melt the metals into magnet alloy",
        MAGNET_2009.raw.value,
        alloyed,
    ),
    magnetStep("magnet", "Press and bake the magnet", alloyed, MAGNET_2009.cost.value),
    magnetStep(
        "magnet-margin",
        "Sell the magnet",
        MAGNET_2009.cost.value,
        MAGNET_2009.price.value,
    ),
    ...[...PARTS].reverse().map(
        (p): ChainStep => ({
            id: `${p.slug}-${p.nodeId}`,
            label:
                p.nodeId === "frameless-motor"
                    ? "Metal to motor"
                    : `Metal to ${p.label.toLowerCase()}`,
            scope: `${p.joint}, ${partYear(p.slug)}`,
            asOf: priceDate(p.slug),
            from: p.metal,
            to: p.cost,
            sources: partSources(p),
            confidence: "modeled",
        }),
    ),
    ...optimusAssembly(),
];

export const CHAIN_GAPS: readonly ChainGap[] = [
    {
        id: "ore",
        label: "Ore to separated oxide to metal",
        why: "We hold oxide and metal prices from different months and markets, so no fair step can be shown.",
    },
    {
        id: "bearings",
        label: "Bearings and housings",
        why: "Only priced as one bundle with the sensors.",
    },
    {
        id: "resale",
        label: "Resale",
        why: "The reseller's buying price for the robot arm joint is not public.",
    },
    {
        id: "test",
        label: "Testing and rejected joints",
        why: "No maker publishes its reject rate.",
    },
];

// ---- What cuts it --------------------------------------------------------

export interface Cut {
    id: string;
    label: string;
    // What changed, one short sentence.
    how: string;
    before: number;
    after: number;
    unit: "USD" | "share" | "index";
    beforeLabel: string;
    afterLabel: string;
    catch: string;
    asOf: string;
    sources: SourceId[];
}

const jointIndex = (slug: BomSlug) => JOINTS.find((j) => j.slug === slug)?.index ?? 0;
const cyberGear = JOINTS.find((j) => j.slug === "xiaomi-cybergear");
const ringTurned = lossById.get("bearing");

export const CUTS: readonly Cut[] = [
    {
        id: "roll",
        label: "Roll bearing rings to shape",
        how: "Forge and roll the ring close to size, then cut less.",
        before: ringTurned?.value ?? 0,
        after: RING_ROLLED_LOST.value,
        unit: "share",
        beforeLabel: "steel lost, turned",
        afterLabel: "steel lost, rolled",
        catch: "Saves steel. The source gives no cost.",
        asOf: RING_ROLLED_LOST.asOf,
        sources: RING_ROLLED_LOST.sources,
    },
    {
        id: "simple",
        label: "Design for making many",
        how: "Pressed powder gears and one cast housing that doubles as the gear seat.",
        before: jointIndex("unitree-qdd"),
        after: jointIndex("xiaomi-cybergear"),
        unit: "index",
        beforeLabel: "Unitree joint motor",
        afterLabel: "Xiaomi CyberGear",
        catch: "Not like for like: CyberGear is smaller, its price is a 2023 launch price, its maker's profit is not public, and it is no longer sold.",
        asOf: cyberGear?.price.asOf ?? "",
        sources: cyberGear?.price.sources ?? [],
    },
    {
        id: "cast",
        label: "Cast the gear cup",
        how: "Inject metallic glass into a mould instead of cutting steel.",
        before: CUP.cutUsd.value,
        after: CUP.castUsd.value,
        unit: "USD",
        beforeLabel: "cut from steel",
        afterLabel: "cast, 10,000 made",
        catch: `A 2016 estimate. The cast cup had not matched steel's life, and a single one would cost $${CUP.castOneUsd.value.toLocaleString("en-US")}.`,
        asOf: CUP.castUsd.asOf,
        sources: CUP.castUsd.sources,
    },
    {
        id: "mould",
        label: "Mould the magnets",
        how: "12 moulded pieces replace 36 cut ones.",
        before: MAGNET_SET_2008.cutPrice.value,
        after: MAGNET_SET_2008.mouldedPrice.value,
        unit: "USD",
        beforeLabel: "cut, per motor",
        afterLabel: "moulded, per motor",
        catch: "2008 quotes at 200,000 motors a year. Moulded magnets are weaker, so the motor needs more of them.",
        asOf: MAGNET_SET_2008.mouldedPrice.asOf,
        sources: MAGNET_SET_2008.mouldedPrice.sources,
    },
].sort((a, b) => a.after / a.before - b.after / b.before) as Cut[];

// Ideas people often name for which we found no figure we could open.
export const CUTS_WITHOUT_FIGURES = [
    "rolled instead of ground screws",
    "skived gears",
    "less dysprosium by grain boundary diffusion",
    "making every part in house",
] as const;

// ---- Tile counts ---------------------------------------------------------

// Whole tiles per band that add up to `total`, by largest remainder.
export function wholeTiles(values: readonly number[], total: number): number[] {
    const all = sum(values);
    if (all <= 0) return values.map(() => 0);
    const exact = values.map((v) => (v / all) * total);
    const out = exact.map(Math.floor);
    const order = exact
        .map((v, i) => [v - Math.floor(v), i] as const)
        .sort((a, b) => b[0] - a[0]);
    for (const [, i] of order.slice(0, total - sum(out))) out[i] = (out[i] ?? 0) + 1;
    return out;
}

// What one 50 mm cup's lost steel was worth, at the /bom price of the steel.
export function cupLostSteelUsd(): number {
    const c = BOM_CASES.find((x) => x.slug === "harmonic-frameless");
    const m = c && nodeMetrics(c).get("flexspline");
    if (!m) return 0;
    return (m.raw / m.mass) * (CUP.billetG.value - CUP.partG.value);
}
