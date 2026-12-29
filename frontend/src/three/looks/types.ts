import { createContext, type RefObject } from "react";

// Four ways of photographing the same scenes. Each sets its own materials,
// light, lens, composition and motion; see the entries in LOOKS.
export const LOOK_IDS = ["studio", "closeup", "section", "xray"] as const;
export type LookId = (typeof LOOK_IDS)[number];

export interface Look {
    id: LookId;
    name: string;
    blurb: string;
    background: string;
    // Camera direction for explodes laid along X, and for process loops.
    explodeDir: [number, number, number];
    loopDir: [number, number, number];
    // Stand the assembly up instead of laying it along X.
    upright: boolean;
    // Where the explode rests, 0 assembled .. 1 apart.
    explode: number;
    // Rotors turn while the scene is live.
    runs: boolean;
    // Show every callout at rest; otherwise only on hover or selection.
    callouts: boolean;
    // Room around the subject; below 1 the subject runs out of the frame.
    margin: number;
    // Direction of the key light, its half size over its distance, and its
    // strength; then the strength and turn of the light around the set.
    key: [number, number, number];
    box: number;
    power: number;
    ambient: number;
    turn: number;
    // Lens opening as a share of the scene's reach: larger blurs more.
    aperture: number;
    // How much the floor mirrors.
    sheen: number;
}

export const LOOKS: Record<LookId, Look> = {
    studio: {
        id: "studio",
        name: "Studio",
        blurb: "A product photograph: every part laid out under large soft boxes on a dark polished floor.",
        background: "#000000",
        explodeDir: [0.62, 0.36, 0.78],
        loopDir: [0.5, 0.42, 0.76],
        upright: false,
        explode: 1,
        runs: false,
        callouts: true,
        margin: 1.12,
        key: [-0.5, 1, 0.75],
        box: 0.42,
        power: 3.4,
        ambient: 1.15,
        turn: 0,
        aperture: 0.012,
        sheen: 0.30,
    },
    closeup: {
        id: "closeup",
        name: "Close-up",
        blurb: "A macro shot: low light from behind, a wide-open lens, and the subject filling the frame.",
        background: "#000000",
        explodeDir: [0.66, 0.34, 0.76],
        loopDir: [0.74, 0.38, 0.58],
        upright: false,
        explode: 0.42,
        runs: false,
        callouts: false,
        margin: 0.88,
        key: [0.35, 0.8, -0.9],
        box: 0.34,
        power: 5,
        ambient: 1,
        turn: 2.4,
        aperture: 0.03,
        sheen: 0.36,
    },
    section: {
        id: "section",
        name: "Cutaway",
        blurb: "A real cutaway model: assembled and running, with a quarter milled out to show the inside.",
        background: "#000000",
        explodeDir: [0.78, 0.56, 0.72],
        loopDir: [0.62, 0.5, 0.72],
        upright: false,
        explode: 0,
        runs: true,
        callouts: false,
        margin: 1.16,
        key: [-0.15, 1, 0.9],
        box: 0.42,
        power: 3.4,
        ambient: 1.1,
        turn: 0.4,
        aperture: 0.01,
        sheen: 0.27,
    },
    xray: {
        id: "xray",
        name: "Glass",
        blurb: "Housings blown in clear glass, with the windings, magnets and gears solid inside, turning.",
        background: "#000000",
        explodeDir: [0.6, 0.3, 0.8],
        loopDir: [0.72, 0.42, 0.7],
        upright: true,
        explode: 0.3,
        runs: true,
        callouts: false,
        margin: 1.16,
        key: [-0.6, 1, 0.3],
        box: 0.42,
        power: 2.4,
        ambient: 1.1,
        turn: -0.5,
        aperture: 0.01,
        sheen: 0.33,
    },
};

export const LookContext = createContext<Look | null>(null);

// Shared rotor angle, advanced by the rig while a scene runs.
export const RunContext = createContext<RefObject<number>>({ current: 0 });
