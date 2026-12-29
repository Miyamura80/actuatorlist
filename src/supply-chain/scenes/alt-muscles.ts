import type { LoopActor, ProcessLoopSpec, Vec3 } from "./spec";

// "Under the hood" loops for the artificial muscles on /alts. Schematic: each
// shows the working principle (what squeezes, what shortens, what lifts the
// load) with the shared part library. Millimetres; Y is up.

const UPRIGHT: Vec3 = [-Math.PI / 2, 0, 0];
const TAU = Math.PI * 2;

// A load on a rod, hanging from the muscle's free end at height `end` and
// lifted by `lift` mm. `keys` are the phases the muscle starts and finishes
// pulling, then starts and finishes letting go.
function load(
    end: number,
    lift: number,
    keys: [number, number, number, number],
): LoopActor[] {
    const [pull, up, release, down] = keys;
    const track: LoopActor["track"] = [
        { at: pull, position: [0, 0, 0] },
        { at: up, position: [0, lift, 0] },
        { at: release, position: [0, lift, 0] },
        { at: down, position: [0, 0, 0] },
    ];
    return [
        {
            id: "load-rod",
            label: "Load rod",
            component: "cylinder",
            props: { radius: 1.2, length: 9 },
            assembled: { position: [0, end - 4, 0], rotation: UPRIGHT },
            track,
        },
        {
            id: "load",
            label: "Load",
            component: "block",
            props: { width: 20, height: 14, depth: 20 },
            assembled: { position: [0, end - 15, 0] },
            track,
        },
    ];
}

const anchor: LoopActor = {
    id: "anchor",
    label: "Fixed mount",
    component: "block",
    props: { width: 40, height: 4, depth: 20 },
    assembled: { position: [0, 40, 0] },
    track: [],
};

// HASEL: a liquid-filled pouch; voltage on the electrodes zips them shut from
// one side, pushing liquid into the rest of the pouch, which bulges and
// shortens.
export const HASEL_LOOP: ProcessLoopSpec = {
    id: "hasel-loop",
    title: "HASEL pouch: electrodes zip, liquid bulges, the pouch shortens",
    duration: 5,
    posterAt: 0.45,
    steps: [
        { at: 0, label: "Voltage off" },
        { at: 0.2, label: "Electrodes zip" },
        { at: 0.45, label: "Pouch contracts" },
        { at: 0.75, label: "Release" },
    ],
    actors: [
        anchor,
        {
            id: "pouch",
            label: "Pouch with liquid dielectric",
            material: "film",
            component: "block",
            props: { width: 30, height: 60, depth: 4 },
            assembled: { position: [0, 8, 0] },
            accent: true,
            track: [
                { at: 0.2, position: [0, 0, 0], scale: 1 },
                { at: 0.45, position: [0, 6, 0], scale: 0.82 },
                { at: 0.75, position: [0, 6, 0], scale: 0.82 },
                { at: 0.92, position: [0, 0, 0], scale: 1 },
            ],
        },
        ...[-1, 1].map(
            (side): LoopActor => ({
                id: side < 0 ? "electrode-front" : "electrode-back",
                label: "Flexible electrode",
                material: "ferrite",
                component: "block",
                props: { width: 30, height: 22, depth: 0.8 },
                assembled: { position: [0, 30, side * 3] },
                track: [
                    { at: 0.2, position: [0, 0, 0], value: 0 },
                    { at: 0.3, value: 1 },
                    { at: 0.45, position: [0, -4, -side * 2], value: 1 },
                    { at: 0.75, position: [0, -4, -side * 2], value: 1 },
                    { at: 0.85, value: 0 },
                    { at: 0.92, position: [0, 0, 0] },
                ],
            }),
        ),
        ...load(-22, 11.4, [0.2, 0.45, 0.75, 0.92]),
    ],
};

// Dielectric elastomer: a stack of soft films between electrodes; the field
// squeezes each film thinner, so the stack shortens and spreads.
export const DEA_LOOP: ProcessLoopSpec = {
    id: "dea-loop",
    title: "Dielectric elastomer stack squeezed thin by the field",
    duration: 4,
    posterAt: 0.45,
    steps: [
        { at: 0, label: "Voltage off" },
        { at: 0.25, label: "Field squeezes films" },
        { at: 0.7, label: "Release" },
    ],
    actors: Array.from({ length: 6 }, (_, i): LoopActor => {
        const y = (i - 2.5) * 7;
        return {
            id: `film-${i + 1}`,
            label: i % 2 === 0 ? "Elastomer film" : "Compliant electrode film",
            material: i % 2 === 0 ? "film" : "ferrite",
            component: "cylinder",
            props: { radius: 22, length: 5 },
            assembled: { position: [0, y, 0], rotation: UPRIGHT },
            accent: i === 0,
            track: [
                { at: 0.25, position: [0, 0, 0], scale: 1, value: 0 },
                { at: 0.45, position: [0, -y * 0.3, 0], scale: 1.12, value: 1 },
                { at: 0.7, position: [0, -y * 0.3, 0], scale: 1.12, value: 1 },
                { at: 0.9, position: [0, 0, 0], scale: 1, value: 0 },
            ],
        };
    }),
};

// Twisted and coiled polymer: a nylon line twisted until it coils; heat
// untwists the fibre and the coil pulls shorter.
export const TCP_LOOP: ProcessLoopSpec = {
    id: "tcp-loop",
    title: "Coiled nylon fibre contracting when heated",
    duration: 5,
    posterAt: 0.45,
    steps: [
        { at: 0, label: "Cool" },
        { at: 0.2, label: "Heat: fibre untwists" },
        { at: 0.45, label: "Coil shortens" },
        { at: 0.75, label: "Cool and relax" },
    ],
    actors: [
        anchor,
        {
            id: "coil",
            label: "Twisted, coiled nylon fibre",
            material: "fibre",
            component: "coil",
            props: { radius: 5, wire: 1.4, pitch: 4, turns: 14 },
            assembled: { position: [0, 8, 0], rotation: UPRIGHT },
            accent: true,
            track: [
                // Shortens towards the mount it hangs from.
                {
                    at: 0.2,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                    scale: 1,
                    value: 0,
                },
                {
                    at: 0.45,
                    position: [0, 4, 0],
                    rotation: [0, 0, TAU / 3],
                    scale: 0.86,
                    value: 1,
                },
                {
                    at: 0.75,
                    position: [0, 4, 0],
                    rotation: [0, 0, TAU / 3],
                    scale: 0.86,
                    value: 1,
                },
                {
                    at: 0.95,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                    scale: 1,
                    value: 0,
                },
            ],
        },
        ...load(-20.5, 8, [0.2, 0.45, 0.75, 0.95]),
    ],
};

// Shape memory alloy: a NiTi spring stretched cold returns to its trained
// short shape when current heats it past its transition.
export const SMA_LOOP: ProcessLoopSpec = {
    id: "sma-loop",
    title: "Shape memory alloy spring snapping back when heated",
    duration: 5,
    posterAt: 0.45,
    steps: [
        { at: 0, label: "Cold, stretched" },
        { at: 0.2, label: "Current heats NiTi" },
        { at: 0.45, label: "Recovers its shape" },
        { at: 0.75, label: "Cools" },
    ],
    actors: [
        anchor,
        {
            id: "spring",
            label: "NiTi wire spring",
            material: "spring",
            component: "coil",
            props: { radius: 8, wire: 0.9, pitch: 5, turns: 10 },
            assembled: { position: [0, 12, 0], rotation: UPRIGHT },
            accent: true,
            track: [
                { at: 0.2, position: [0, 0, 0], scale: 1, value: 0 },
                { at: 0.4, position: [0, 6.5, 0], scale: 0.75, value: 1 },
                { at: 0.75, position: [0, 6.5, 0], scale: 0.75, value: 1 },
                { at: 0.95, position: [0, 0, 0], scale: 1, value: 0 },
            ],
        },
        ...load(-13.5, 13, [0.2, 0.4, 0.75, 0.95]),
    ],
};

// McKibben muscle (pneumatic or hydraulic): an inner bladder in a braided
// sleeve; pressure widens it and the braid angle turns that into pull.

// Opacity track that swaps the relaxed and contracted shapes with the
// pressure cycle: `from` is the relaxed opacity.
function fade(from: 0 | 1): LoopActor["track"] {
    const to = 1 - from;
    return [
        { at: 0.2, opacity: from },
        { at: 0.4, opacity: to },
        { at: 0.75, opacity: to },
        { at: 0.95, opacity: from },
    ];
}
function mckibben(
    id: string,
    title: string,
    medium: string,
    withPump: boolean,
): ProcessLoopSpec {
    // The renderer scales uniformly, so the contracted muscle (12 mm shorter,
    // wider) is its own geometry that fades in as the relaxed one fades out.
    // Both hang from the mount, so the free end and the load rise together.
    const relaxed = fade(1);
    const contracted = fade(0);
    const actors: LoopActor[] = [
        anchor,
        {
            id: "bladder",
            label: `Rubber bladder (${medium} inside)`,
            material: "rubber",
            component: "cylinder",
            props: { radius: 7, length: 56 },
            assembled: { position: [0, 8, 0], rotation: UPRIGHT },
            track: relaxed,
        },
        {
            id: "bladder-full",
            label: "Pressurised bladder, wider and shorter",
            material: "rubber",
            component: "cylinder",
            props: { radius: 9.5, length: 44 },
            assembled: { position: [0, 14, 0], rotation: UPRIGHT },
            track: contracted,
        },
        {
            id: "braid",
            label: "Braided sleeve",
            material: "fibre",
            component: "coil",
            props: {
                radius: 8,
                wire: 0.5,
                pitch: 7,
                turns: 8,
                strands: 3,
                crossed: true,
            },
            assembled: { position: [0, 8, 0], rotation: UPRIGHT },
            accent: true,
            track: relaxed,
        },
        {
            id: "braid-full",
            label: "Braid at a wider angle",
            material: "fibre",
            component: "coil",
            props: {
                radius: 10.5,
                wire: 0.5,
                pitch: 5.5,
                turns: 8,
                strands: 3,
                crossed: true,
            },
            assembled: { position: [0, 14, 0], rotation: UPRIGHT },
            accent: true,
            track: contracted,
        },
        ...load(-20, 12, [0.2, 0.4, 0.75, 0.95]),
    ];
    if (withPump)
        actors.push({
            id: "pump",
            label: "Electric pump and valve",
            component: "block",
            props: { width: 16, height: 12, depth: 16 },
            assembled: { position: [34, 40, 0] },
            track: [
                { at: 0.15, value: 0 },
                { at: 0.2, value: 1 },
                { at: 0.45, value: 0 },
            ],
        });
    return {
        id,
        title,
        duration: 5,
        posterAt: 0.45,
        steps: [
            { at: 0, label: "Vent" },
            { at: 0.2, label: `${medium} in` },
            { at: 0.45, label: "Widens, shortens" },
            { at: 0.75, label: "Vent" },
        ],
        actors,
    };
}

export const MCKIBBEN_LOOP = mckibben(
    "mckibben-loop",
    "McKibben muscle: pressure widens the braid and shortens it",
    "Air",
    false,
);

export const HYDRAULIC_MUSCLE_LOOP = mckibben(
    "hydraulic-muscle-loop",
    "Hydraulic artificial muscle driven by an electric pump",
    "Oil",
    true,
);

export const ALT_MUSCLE_SCENES = {
    hasel: HASEL_LOOP,
    dea: DEA_LOOP,
    tcp: TCP_LOOP,
    sma: SMA_LOOP,
    mckibben: MCKIBBEN_LOOP,
    hydraulicMuscle: HYDRAULIC_MUSCLE_LOOP,
};
