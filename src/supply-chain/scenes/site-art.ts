import type { ExplodeSceneSpec, Vec3 } from "./spec";

// The two 3D pieces outside the supply-chain pages: the home hero's actuator
// and the product page's conceptual stack. Generic, not any maker's model.
// Millimetres.

const z = (v: number): Vec3 => [0, 0, v];

export const HERO_ACTUATOR: ExplodeSceneSpec = {
    id: "home-hero",
    title: "Rotary actuator",
    stagger: 0.03,
    parts: [
        {
            id: "driver",
            label: "Driver board",
            component: "pcb",
            props: { shape: "round", width: 78, thickness: 1.6, bore: 9, chips: 7 },
            assembled: { position: z(-24) },
            explodedOffset: z(-150),
        },
        {
            id: "encoder",
            label: "Encoder",
            component: "encoder",
            props: { radius: 13, thickness: 3, kind: "magnetic" },
            assembled: { position: z(-20) },
            explodedOffset: z(-116),
        },
        {
            id: "housing",
            label: "Housing",
            component: "housing",
            props: {
                profile: "cup",
                outer: 50,
                length: 40,
                wall: 3.4,
                ribs: 30,
                bolts: 10,
                bore: 9,
            },
            assembled: { position: z(2) },
            explodedOffset: z(-76),
        },
        {
            id: "windings",
            label: "Windings",
            component: "winding-coils",
            props: { slots: 24, outer: 34, inner: 13, length: 15, teeth: "outer" },
            assembled: { position: z(-3) },
            explodedOffset: z(-28),
        },
        {
            id: "stator",
            label: "Stator",
            component: "lamination-stack",
            props: {
                slots: 24,
                outer: 34,
                inner: 13,
                length: 15,
                teeth: "outer",
            },
            assembled: { position: z(-3) },
            explodedOffset: z(-28),
        },
        {
            id: "rotor",
            label: "Magnet rotor",
            component: "magnet-ring",
            props: {
                poles: 28,
                outer: 45.5,
                inner: 36.5,
                length: 17,
                backIron: 3,
                backIronSide: "outer",
            },
            assembled: { position: z(-3) },
            explodedOffset: z(18),
        },
        {
            id: "planetary",
            label: "Planetary stage",
            component: "planetary-stage",
            props: {
                sunTeeth: 14,
                planetTeeth: 21,
                planets: 3,
                module: 1.1,
                width: 9,
                rim: 38,
            },
            assembled: { position: z(13) },
            explodedOffset: z(52),
        },
        {
            id: "bearing",
            label: "Output bearing",
            component: "bearing",
            props: { kind: "crossed-roller", outer: 41, inner: 29, width: 8 },
            assembled: { position: z(22.5) },
            explodedOffset: z(84),
        },
        {
            id: "cover",
            label: "Front cover",
            component: "ring",
            props: { outer: 50, inner: 38, length: 4 },
            assembled: { position: z(28.5) },
            explodedOffset: z(108),
        },
        {
            id: "output",
            label: "Output flange",
            material: "anodised",
            component: "cylinder",
            props: { radius: 28, length: 7, bore: 8, flange: true },
            assembled: { position: z(28) },
            explodedOffset: z(134),
            accent: true,
        },
        {
            id: "bolts",
            label: "Cover bolts",
            component: "bolt",
            props: { diameter: 3.2, length: 11, count: 10, circle: 46 },
            assembled: { position: z(27) },
            explodedOffset: z(160),
        },
    ],
};

// Three plain solids: the product page promises a concept, so nothing here
// may look like the inside of a real product.
export const PRODUCT_CONCEPT: ExplodeSceneSpec = {
    id: "product-concept",
    title: "Conceptual product stack",
    parts: [
        {
            id: "boundary",
            label: "System boundary",
            component: "cylinder",
            props: { radius: 40, length: 9 },
            assembled: { position: z(-27) },
            explodedOffset: z(-46),
        },
        {
            id: "outline",
            label: "Product envelope",
            component: "housing",
            props: { profile: "tube", outer: 50, length: 44, wall: 7 },
            explodedOffset: z(0),
        },
        {
            id: "interface",
            label: "Mechanical interface",
            component: "cylinder",
            props: { radius: 42, length: 10, bore: 15 },
            assembled: { position: z(27) },
            explodedOffset: z(46),
            accent: true,
        },
        {
            id: "mounts",
            label: "Mounting points",
            component: "bolt",
            props: { diameter: 5, length: 12, count: 6, circle: 30 },
            assembled: { position: z(30) },
            explodedOffset: z(46),
        },
    ],
};
