import { createContext, type RefObject } from "react";

// Four complete treatments of the same scenes. Each sets its own materials,
// camera, composition and motion; see the entries in LOOKS.
export const LOOK_IDS = ["studio", "section", "iso", "xray"] as const;
export type LookId = (typeof LOOK_IDS)[number];

export interface Look {
    id: LookId;
    name: string;
    blurb: string;
    background: string;
    // Orthographic isometric camera instead of perspective.
    ortho: boolean;
    // Camera direction for explodes laid along X, and for process loops.
    explodeDir: [number, number, number];
    loopDir: [number, number, number];
    // Stand the assembly up instead of laying it along X.
    upright: boolean;
    // Where the explode rests, 0 assembled .. 1 apart.
    explode: number;
    // Rotors turn while the scene is live.
    runs: boolean;
    // Slow camera sway, radians each way.
    sway: number;
    // Cut chamfers and real threads into the parts.
    detailed: boolean;
    // Show every callout at rest; otherwise only on hover or selection.
    callouts: boolean;
}

export const LOOKS: Record<LookId, Look> = {
    studio: {
        id: "studio",
        name: "Studio",
        blurb: "Product photography: machined metal, copper and magnets under soft light, laid out part by part.",
        background: "#0b0d0e",
        ortho: false,
        explodeDir: [0.62, 0.36, 0.78],
        loopDir: [0.5, 0.42, 0.76],
        upright: false,
        explode: 1,
        runs: false,
        sway: 0.12,
        detailed: true,
        callouts: true,
    },
    section: {
        id: "section",
        name: "Section",
        blurb: "Assembled and running, with a quarter cut away and every cut face hatched by material.",
        background: "#12181a",
        ortho: false,
        explodeDir: [0.78, 0.56, 0.72],
        loopDir: [0.62, 0.5, 0.72],
        upright: false,
        explode: 0,
        runs: true,
        sway: 0,
        detailed: true,
        callouts: false,
    },
    iso: {
        id: "iso",
        name: "Isometric",
        blurb: "A flat technical illustration on a light ground: one colour per job, ink outlines, no perspective.",
        background: "#e8ece8",
        ortho: true,
        explodeDir: [1, 0.82, 1],
        loopDir: [1, 0.82, 1],
        upright: false,
        explode: 1,
        runs: false,
        sway: 0,
        detailed: false,
        callouts: true,
    },
    xray: {
        id: "xray",
        name: "X-ray",
        blurb: "Glass housings standing upright, with the copper, magnets and gears solid inside, turning slowly.",
        background: "#000000",
        ortho: false,
        explodeDir: [0.6, 0.3, 0.8],
        loopDir: [0.72, 0.42, 0.7],
        upright: true,
        explode: 0.3,
        runs: true,
        sway: 0.45,
        detailed: false,
        callouts: false,
    },
};

export const LookContext = createContext<Look | null>(null);

// Shared rotor angle, advanced by the rig while a scene runs.
export const RunContext = createContext<RefObject<number>>({ current: 0 });
