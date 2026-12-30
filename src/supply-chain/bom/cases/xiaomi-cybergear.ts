import type { Vec3 } from "../../scenes/spec";
import type { Sourced } from "../../sourced";
import { CNY_PER_USD } from "../commodities";
import {
    BEARING_ROUTE,
    BOARD_ROUTE,
    CAST_ROUTE,
    FASTENER_ROUTE,
    LAMINATION_ROUTE,
    MAGNET_STEPS,
    TURNED_ROUTE,
    WINDING_ROUTE,
    blankReference,
    boardCopper,
    chip,
    disc,
    listed,
    magnetContent,
    magnetGrams,
    piece,
    ring,
} from "../make";
import type { BomCase, BomNode } from "../types";

// Xiaomi CyberGear, the 7.75:1 planetary joint in CyberDog 2, also sold on
// its own for small arms and legs. The best documented planetary joint we
// found: two independent teardowns read the chips, the slot and pole counts
// and the gear teeth, and the design team published the specification. Chip
// makers are therefore confirmed here, not typical stand-ins. Sizes of the
// parts nobody measured are our model, fitted to the published 317 g.
// Plastic parts (rear cover, board bracket, lead shield, graphite washers)
// have no cited material price, so they are named in notes and not weighed.

const z = (v: number): Vec3 => [0, 0, v];
const TEARDOWN = ["zhihu-cybergear-teardown"];
const CHIPS = ["chargerlab-cybergear"];
const SPEC = ["zhihu-cybergear-design-team"];
const shape = { sources: TEARDOWN, inferred: true } as const;

const PRICE_CNY = 499;
const PRICE: Sourced<number> = {
    value: Math.round((PRICE_CNY / CNY_PER_USD) * 100) / 100,
    unit: "USD",
    sources: ["smm-cybergear-launch"],
    asOf: "2023-08",
    confidence: "reported",
    note: `Xiaomi's launch price of CNY ${PRICE_CNY} for one unit, at ${CNY_PER_USD} CNY per USD. Xiaomi has since stopped selling it; resellers ask more.`,
};

const MASS: Sourced<number> = {
    value: 317,
    unit: "g",
    range: [314, 320],
    sources: SPEC,
    asOf: "2023",
    confidence: "reported",
    note: "317 g plus or minus 3 g per the design team; the teardowns weighed 297 g and 315 g.",
};

const XIAOMI: Pick<BomNode, "makerIds" | "makerConfidence" | "makerNote"> = {
    makerIds: ["xiaomi"],
    makerConfidence: "reported",
    makerNote:
        "Xiaomi designed and sold the actuator; the factory that builds it is not public.",
};

// The teardown counts 12, 34 and 81 teeth with 9.5 mm between sun and planet.
// Profile shift takes up the odd ring tooth. The 3D part meshes unshifted
// gears, so its ring has 80 teeth and its planets sit a little off 120 degrees. Three planets is our assumption.
const PLANET = {
    sunTeeth: 12,
    planetTeeth: 34,
    planets: 3,
    module: 0.41,
    width: 8,
    rim: 18.5,
} as const;

const MAGNET = magnetGrams(ring(32.3, 30.5, 10, 0.85), TEARDOWN);
const ENCODER_MAGNET = magnetGrams(disc(3, 2), TEARDOWN);

const steel = (v: ReturnType<typeof ring>, label = "Iron alloy") => ({
    label,
    seriesId: "bearing-steel",
    v,
});
// The teardown weighed the gears at 6.5 g/cm3 against 7.85 for solid steel.
const PM_FILL = 0.75;
const PM_ROUTE = ["Press powder", "Sinter", "Grind bore"];

const motor: BomNode = {
    id: "motor",
    label: "Outrunner motor",
    kind: "assembly",
    ...XIAOMI,
    sources: TEARDOWN,
    note: "24 slots and 28 poles, a custom 6010-size outrunner with the gears nested inside its stator.",
    children: [
        {
            id: "stator",
            label: "Stator",
            kind: "assembly",
            sources: CHIPS,
            note: "The core is overmoulded in plastic and the windings are varnished.",
            children: [
                piece(
                    "stator-core",
                    "Lamination stack",
                    {
                        label: "Electrical steel",
                        seriesId: "electrical-steel",
                        v: ring(30, 20, 10, 0.55),
                    },
                    TEARDOWN,
                    {
                        ...shape,
                        route: LAMINATION_ROUTE,
                        makerNote: "Steel mill and stamping shop not public.",
                        part3d: {
                            component: "lamination-stack",
                            props: {
                                slots: 24,
                                outer: 30,
                                inner: 20,
                                length: 10,
                                teeth: "outer",
                            },
                            assembled: { position: z(-2) },
                            explodedOffset: z(0),
                        },
                    },
                ),
                piece(
                    "stator-winding",
                    "Copper windings",
                    { label: "Copper", seriesId: "copper", v: ring(30, 20, 10, 0.27) },
                    TEARDOWN,
                    {
                        ...shape,
                        route: WINDING_ROUTE,
                        makerIds: ["jiangxi-copper"],
                        makerConfidence: "modeled",
                        makerNote:
                            "China's largest copper producer stands in for the wire's source.",
                        part3d: {
                            component: "winding-coils",
                            props: {
                                slots: 24,
                                outer: 30,
                                inner: 20,
                                length: 10,
                                teeth: "outer",
                            },
                            assembled: { position: z(-2) },
                            explodedOffset: z(-28),
                        },
                    },
                ),
            ],
        },
        {
            id: "rotor",
            label: "Outer rotor",
            kind: "assembly",
            ...shape,
            note: "Pulls straight out by hand once the board is off.",
            part3d: {
                component: "magnet-ring",
                props: {
                    poles: 28,
                    outer: 34,
                    inner: 30.5,
                    length: 10,
                    backIron: 1.7,
                    backIronSide: "outer",
                },
                assembled: { position: z(-2) },
                explodedOffset: z(28),
            },
            children: [
                {
                    id: "rotor-magnet",
                    label: "NdFeB magnets",
                    kind: "component",
                    qty: 1,
                    makerNote:
                        "Magnet supplier not public; any of China's large magnet makers could supply it.",
                    alternateMakerIds: [
                        "ningbo-yunsheng",
                        "zhong-ke-san-huan",
                        "jl-mag",
                    ],
                    processStepIds: MAGNET_STEPS,
                    references: [blankReference(MAGNET)],
                    ...shape,
                    note: "28 magnets inside the rotor cup; the set is counted as one part.",
                    children: magnetContent("rotor-magnet", MAGNET),
                },
                piece(
                    "rotor-cup",
                    "Rotor back iron",
                    { label: "Steel", seriesId: "carbon-steel", v: ring(34, 32.3, 10) },
                    TEARDOWN,
                    { ...shape, route: TURNED_ROUTE },
                ),
                piece(
                    "rotor-plate",
                    "Rotor end plate",
                    {
                        label: "Aluminium",
                        seriesId: "aluminium",
                        v: disc(34, 1.2, 0.7),
                    },
                    TEARDOWN,
                    {
                        ...shape,
                        route: ["CNC machine", "Press sun gear"],
                        note: "Closes the cup and carries the sun gear and the encoder magnet.",
                    },
                ),
            ],
        },
    ],
};

const gearbox: BomNode = {
    id: "planetary",
    label: "Planetary gear stage",
    kind: "assembly",
    ...XIAOMI,
    sources: TEARDOWN,
    note: "One stage: 12-tooth sun, 34-tooth planets and an 81-tooth ring give 7.75:1.",
    part3d: {
        component: "planetary-stage",
        props: PLANET,
        assembled: { position: z(0) },
        explodedOffset: z(56),
    },
    children: [
        piece("sun-gear", "Sun gear", steel(disc(2.7, 8, PM_FILL)), TEARDOWN, {
            ...shape,
            route: PM_ROUTE,
        }),
        piece(
            "planet-gears",
            "Planet gear",
            steel(ring(6.9, 2.5, 8, PM_FILL)),
            TEARDOWN,
            {
                ...shape,
                qty: 3,
                route: PM_ROUTE,
                note: "Lighter than solid steel, magnetic, with ground bores: probably pressed iron powder. The teardown does not name the process.",
            },
        ),
        piece(
            "planet-pins",
            "Planet pin",
            steel(disc(1.5, 10), "Pin steel"),
            TEARDOWN,
            {
                ...shape,
                qty: 3,
                route: ["Cut wire", "Harden", "Centreless grind"],
            },
        ),
        piece(
            "planet-needles",
            "Planet needle bearing",
            steel(ring(2.5, 1.5, 8, 0.5), "Bearing steel"),
            TEARDOWN,
            {
                ...shape,
                qty: 3,
                route: BEARING_ROUTE,
                alternateMakerIds: ["zwz-bearing", "nippon-thompson"],
                makerNote: "Needle rollers seen in the teardown; supplier not public.",
                note: "Graphite washers keep the gears off the carrier.",
            },
        ),
        piece(
            "ring-gear",
            "Ring gear insert",
            steel(ring(18.5, 16.8, 8, 0.95)),
            TEARDOWN,
            {
                ...shape,
                route: ["Form ring", "Cut teeth", "Cast into housing"],
                note: "Magnetic, while the housing around it is not: an iron insert that the housing is die-cast onto, so there is no press fit to slip.",
            },
        ),
        piece(
            "planet-carrier",
            "Planet carrier",
            {
                label: "Aluminium",
                seriesId: "aluminium",
                v: disc(15, 5, 0.75),
            },
            [...TEARDOWN, ...SPEC],
            {
                inferred: true,
                route: ["CNC machine", "Anodise"],
                note: "The output flange: six threaded holes take the driven link.",
                part3d: {
                    component: "cylinder",
                    props: { radius: 15, length: 5, bore: 3, flange: true },
                    assembled: { position: z(9) },
                    explodedOffset: z(84),
                    accent: true,
                },
            },
        ),
    ],
};

// Distributor prices, all but the MOSFET for the exact part the teardown reads.
const READ = "2026-12";
const MCU_COST = listed(
    1.21,
    [1.21, 2.36],
    ["lcsc-gd32f303ret6"],
    READ,
    "LCSC's best volume tier for this exact part; one costs up to twice as much.",
);
const GATE_COST = listed(
    2.78,
    [2.78, 7.17],
    ["lcsc-6edl7141"],
    READ,
    "LCSC's lowest price for this exact part; an older listing asked $7.17 for one.",
);
const FET_COST = listed(
    0.17,
    [0.17, 0.58],
    ["lcsc-mgc031n06n"],
    READ,
    "No listing found for the JieJie part, so this is LCSC's lowest price for a comparable 60 V, 3.1 milliohm MOSFET in the same package.",
    "modeled",
);
const CAN_COST = listed(
    0.86,
    [0.78, 1.31],
    ["octopart-novosense"],
    READ,
    "Volume price for this exact part at distributors listed on Octopart.",
);
const ENCODER_COST = listed(
    2.97,
    [2.27, 3.48],
    ["lcsc-as5047p"],
    READ,
    "LCSC's lowest price for this exact part.",
);
const CONNECTOR_COST = listed(
    0.34,
    [0.33, 0.44],
    ["lcsc-xt30-2-2"],
    READ,
    "LCSC's 1,000-unit tier for Amass's XT30(2+2) board connector, the type on this motor.",
);

const SEEN = { makerConfidence: "reported", inferred: false } as const;

const electronics: BomNode = {
    id: "driver-board",
    label: "FOC driver board",
    kind: "assembly",
    ...XIAOMI,
    sources: [...CHIPS, ...SPEC],
    note: "A 65 mm round board behind the motor, talking CAN. Every main chip is marked and named in the teardown.",
    part3d: {
        component: "pcb",
        props: { shape: "round", width: 65, thickness: 1.6, bore: 4, chips: 9 },
        assembled: { position: z(-13) },
        explodedOffset: z(-84),
    },
    children: [
        piece(
            "bare-board",
            "Bare circuit board",
            { label: "Board copper", seriesId: "copper", v: boardCopper(32.5) },
            SPEC,
            {
                route: BOARD_ROUTE,
                inferred: true,
                makerNote: "Board fab not public.",
            },
        ),
        chip("mcu", "Motor-control MCU", 12, CHIPS, {
            ...SEEN,
            unitCost: MCU_COST,
            makerIds: ["gigadevice"],
            makerNote: "GigaDevice GD32F303RET6, read off the board.",
        }),
        chip("gate-driver", "Gate driver", 9, CHIPS, {
            ...SEEN,
            unitCost: GATE_COST,
            makerIds: ["infineon"],
            makerNote: "Infineon 6EDL7141, read off the board.",
            note: "Three half-bridge drivers, current amplifiers and a buck converter in one chip.",
        }),
        chip("power-mosfets", "Power MOSFET", 7, CHIPS, {
            ...SEEN,
            qty: 6,
            unitCost: FET_COST,
            makerIds: ["jiejie-micro"],
            makerNote: "JieJie JMGG031V06A, 60 V, read off the board.",
        }),
        chip("can-transceiver", "CAN transceiver", 2, CHIPS, {
            ...SEEN,
            unitCost: CAN_COST,
            makerIds: ["novosense"],
            makerNote: "NOVOSENSE NCA1051, read off the board.",
        }),
        chip("regulator", "Voltage regulator", 1, CHIPS, {
            inferred: false,
            makerNote: "Will Semiconductor WL2803E33, read off the board.",
        }),
        chip("protection-diodes", "Surge protection diode", 4, CHIPS, {
            inferred: false,
            qty: 2,
            makerNote: "An SMCJ30A and a 1SMAF4733A from DIYI, read off the board.",
        }),
        piece(
            "buck-inductor",
            "Buck converter inductor",
            {
                label: "Copper",
                seriesId: "copper",
                v: { cm3: 0.01, how: "Winding of a small 10 uH power inductor" },
            },
            CHIPS,
            {
                route: ["Wind coil", "Press core", "Plate ends"],
                inferred: true,
                makerNote: "Not public.",
            },
        ),
        piece(
            "connector",
            "Power and CAN connector",
            {
                label: "Copper alloy",
                seriesId: "copper",
                v: { cm3: 0.12, how: "Two power and two signal pins" },
            },
            CHIPS,
            {
                route: ["Turn pins", "Gold-plate", "Mould body"],
                inferred: true,
                unitCost: CONNECTOR_COST,
                makerNote: "An XT30(2+2); Amass makes this type.",
            },
        ),
    ],
};

const encoder: BomNode = {
    id: "magnetic-encoder",
    label: "Magnetic encoder",
    kind: "assembly",
    sources: CHIPS,
    note: "A magnet in the rotor shaft over a 14-bit angle sensor on the board. It reads the motor side only.",
    part3d: {
        component: "encoder",
        props: { radius: 7, thickness: 2, kind: "magnetic" },
        assembled: { position: z(-10) },
        explodedOffset: z(-58),
    },
    children: [
        chip("encoder-chip", "Angle sensor chip", 5, CHIPS, {
            ...SEEN,
            unitCost: ENCODER_COST,
            makerIds: ["ams-osram"],
            makerNote: "ams AS5047P, read off the board.",
        }),
        {
            id: "encoder-magnet",
            label: "Diametric magnet",
            kind: "component",
            sources: CHIPS,
            inferred: true,
            processStepIds: MAGNET_STEPS,
            alternateMakerIds: ["ningbo-yunsheng"],
            makerNote: "Not public.",
            children: magnetContent("encoder-magnet", ENCODER_MAGNET),
        },
    ],
};

const housing: BomNode = {
    id: "housing",
    label: "Housing",
    kind: "assembly",
    ...XIAOMI,
    sources: [...CHIPS, ...TEARDOWN],
    note: "Black aluminium, 71.6 mm across and 36.3 mm deep as measured. The plastic rear cover is not weighed here.",
    part3d: {
        component: "housing",
        props: {
            profile: "cup",
            outer: 35.8,
            length: 34,
            wall: 1.5,
            ribs: 0,
            bolts: 6,
            bore: 16,
        },
        assembled: { rotation: [Math.PI, 0, 0] },
        explodedOffset: z(138),
    },
    children: [
        piece(
            "housing-shell",
            "Cast shell",
            {
                label: "Aluminium",
                seriesId: "aluminium",
                v: {
                    cm3:
                        (Math.PI *
                            ((35.8 ** 2 - 34.3 ** 2) * 34 +
                                (35.8 ** 2 - 16 ** 2) * 3)) /
                        1000,
                    how: "Cup r 35.8 mm, 34 mm long, 1.5 mm wall and a 3 mm face",
                },
            },
            CHIPS,
            {
                inferred: true,
                route: CAST_ROUTE,
                note: "Die-cast around the ring gear insert.",
            },
        ),
        piece(
            "stator-seat",
            "Stator seat",
            { label: "Aluminium", seriesId: "aluminium", v: ring(20, 18.5, 12) },
            TEARDOWN,
            {
                ...shape,
                route: CAST_ROUTE,
                note: "The sleeve between the ring gear and the stator, cast with the shell.",
            },
        ),
        piece(
            "fasteners",
            "Screw",
            { label: "Steel", seriesId: "carbon-steel", v: disc(1.25, 6) },
            TEARDOWN,
            {
                ...shape,
                qty: 8,
                route: FASTENER_ROUTE,
                note: "Cover, board and carrier screws; the count is ours.",
                part3d: {
                    component: "bolt",
                    props: { diameter: 2.5, length: 6, count: 4, circle: 32 },
                    assembled: { position: z(-17) },
                    explodedOffset: z(-108),
                },
            },
        ),
    ],
};

export const XIAOMI_CYBERGEAR: BomCase = {
    slug: "xiaomi-cybergear",
    name: "Xiaomi CyberGear planetary joint",
    short: "Xiaomi CyberGear",
    subject: "Planetary joint for small robot arms and legs, 7.75:1",
    actuatorId: "xiaomi-cybergear",
    price: PRICE,
    massG: MASS,
    volumeAssumption: "Launch price for one unit, set in 2023.",
    month: "2026-09",
    why: "A consumer-priced planetary joint, and the only case here whose main chips are all named: public teardowns read them off the board.",
    takeaway:
        "The chips and connector list for about $9 of a $69 joint, and a third of that is one Austrian angle sensor.",
    uses: {
        actuators: [{ id: "xiaomi-cybergear", relation: "this" }],
        // CyberDog 2 is in the robots catalog with twelve of these joints.
        robotMotorIds: ["xiaomi-cybergear"],
    },
    root: {
        id: "xiaomi-cybergear",
        label: "CyberGear planetary joint",
        kind: "assembly",
        unitCost: PRICE,
        ...XIAOMI,
        sources: [...SPEC, "smm-cybergear-launch"],
        note: "4 N·m rated and 12 N·m peak at 24 V, per the design team. Xiaomi's margin on it is not public, so labour and overhead here includes any profit.",
        route: [
            "Wind stator",
            "Bond magnets",
            "Assemble gearbox",
            "Fit board",
            "Calibrate encoder",
            "Test",
        ],
        children: [
            motor,
            gearbox,
            electronics,
            encoder,
            piece(
                "bearings",
                "Ball bearing",
                steel(ring(15, 11, 5, 0.55), "Bearing steel"),
                TEARDOWN,
                {
                    ...shape,
                    qty: 2,
                    route: BEARING_ROUTE,
                    makerNote: "Bearing supplier not public.",
                    alternateMakerIds: ["zwz-bearing", "lyc-bearing", "nsk"],
                    note: "Held between the carrier and its wide, flat screws. Count and size are ours.",
                    part3d: {
                        component: "bearing",
                        props: { kind: "deep-groove", outer: 15, inner: 11, width: 5 },
                        assembled: { position: z(6) },
                        explodedOffset: z(70),
                    },
                },
            ),
            housing,
        ],
    },
};
