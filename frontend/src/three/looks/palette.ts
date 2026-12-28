import type { PartShape } from "../../../../src/supply-chain/scenes/spec";
import type { Piece } from "../parts/geometry";

// What each piece of a part is made of. The scene data only carries shapes
// and labels, so the material follows from the part kind, with the label
// deciding the generic ones (a "cylinder" may be a shaft, a rubber bladder or
// a laser beam).

export interface Finish {
    // Colour, metalness and roughness for the lit looks.
    color: string;
    metal: number;
    rough: number;
    // Flat colour for the isometric look.
    flat: string;
    // A structural shell: glass in the X-ray look, cut open in the section.
    shell?: boolean;
    // Fluids, glass and films: how much light they stop.
    opacity?: number;
    // Lit from within (hot metal, lamps, laser light).
    emits?: number;
}

const FINISHES = {
    housing: { color: "#5d686d", metal: 0.9, rough: 0.36, flat: "#35606b", shell: true },
    alu: { color: "#b4bcc0", metal: 1, rough: 0.34, flat: "#b9c8cb", shell: true },
    steel: { color: "#c9ced1", metal: 1, rough: 0.22, flat: "#d5dddd" },
    ball: { color: "#eef1f2", metal: 1, rough: 0.08, flat: "#f7faf8" },
    lamination: { color: "#7b868c", metal: 0.9, rough: 0.48, flat: "#8fa1a8", shell: true },
    dark: { color: "#495257", metal: 0.7, rough: 0.5, flat: "#46565c", shell: true },
    copper: { color: "#d9772f", metal: 1, rough: 0.3, flat: "#e5843c" },
    magnetN: { color: "#c23c30", metal: 0.35, rough: 0.34, flat: "#d9503f" },
    magnetS: { color: "#aeb8be", metal: 0.95, rough: 0.2, flat: "#f0ece2" },
    ferrite: { color: "#383436", metal: 0.25, rough: 0.7, flat: "#5d5560" },
    gear: { color: "#c8b48a", metal: 1, rough: 0.26, flat: "#f0c251" },
    gearRing: { color: "#8d979c", metal: 1, rough: 0.34, flat: "#6fa6a8", shell: true },
    brass: { color: "#d8a94a", metal: 1, rough: 0.24, flat: "#f0c251" },
    spring: { color: "#a9c4cc", metal: 1, rough: 0.18, flat: "#63bdb9" },
    tool: { color: "#d9b04c", metal: 1, rough: 0.28, flat: "#f0c251" },
    board: { color: "#167a50", metal: 0.1, rough: 0.45, flat: "#3a9a6c" },
    chip: { color: "#33393d", metal: 0.3, rough: 0.28, flat: "#263236" },
    plastic: { color: "#e6e2d6", metal: 0, rough: 0.5, flat: "#f7f3e8" },
    bolt: { color: "#3a3f42", metal: 0.9, rough: 0.35, flat: "#2f3d42" },
    abrasive: { color: "#a8694f", metal: 0, rough: 0.95, flat: "#d08a6c" },
    rubber: { color: "#23282a", metal: 0, rough: 0.8, flat: "#3e4c50", shell: true },
    fibre: { color: "#e9d9b0", metal: 0, rough: 0.55, flat: "#f2d98d" },
    film: { color: "#e29a8a", metal: 0, rough: 0.3, flat: "#efb3a2", opacity: 0.72 },
    glass: { color: "#bfeef0", metal: 0.1, rough: 0.05, flat: "#a5dbdb", opacity: 0.42 },
    aqueous: { color: "#3aa6c4", metal: 0, rough: 0.12, flat: "#6fc3d6", opacity: 0.78 },
    organic: { color: "#e0a63e", metal: 0, rough: 0.12, flat: "#f2c464", opacity: 0.82 },
    refractory: { color: "#cfc6b8", metal: 0, rough: 0.85, flat: "#dcd2c0", shell: true },
    rockA: { color: "#8b7763", metal: 0, rough: 1, flat: "#c4a988" },
    rockB: { color: "#745f4e", metal: 0, rough: 1, flat: "#ad8f6f" },
    rockC: { color: "#5e4c40", metal: 0, rough: 1, flat: "#947658" },
    ore: { color: "#4a3d37", metal: 0, rough: 1, flat: "#7b6049" },
    paint: { color: "#f0b429", metal: 0.1, rough: 0.4, flat: "#f5bd35" },
    alloy: { color: "#8f979c", metal: 0.9, rough: 0.42, flat: "#a9b5ba" },
    light: { color: "#7de6e2", metal: 0, rough: 0.3, flat: "#38b8b2", emits: 1.6 },
    anodised: { color: "#2fa8a4", metal: 0.9, rough: 0.3, flat: "#38b8b2" },
} satisfies Record<string, Finish>;

export type FinishId = keyof typeof FINISHES;
export const finish = (id: FinishId): Finish => FINISHES[id];

// First match wins and covers every piece of the part.
const BY_LABEL: [RegExp, FinishId][] = [
    [/laser beam|uv lamp/i, "light"],
    [/graphite|electrode/i, "ferrite"],
    [/bladder|hose/i, "rubber"],
    [/nylon|braid|cable/i, "fibre"],
    [/elastomer film|pouch/i, "film"],
    [/aqueous/i, "aqueous"],
    [/organic/i, "organic"],
    [/niti|torsion/i, "spring"],
    [/upper bench/i, "rockA"],
    [/middle bench/i, "rockB"],
    [/lower bench/i, "rockC"],
    [/pit floor/i, "ore"],
    [/haul truck/i, "paint"],
    [/crucible|tundish|furnace tube/i, "refractory"],
    [/copper wheel|field coil|pulse coil|phase [abc] coil/i, "copper"],
    [/diamond wire/i, "brass"],
    [/ferrite magnet/i, "ferrite"],
    [/alloy flake|sintered|pressed block|magnet segments/i, "alloy"],
    [/dy\/tb/i, "anodised"],
    [/drum sector|rotor disc/i, "alu"],
    [/retaining sleeve|pole pieces|cylinder barrel|bearing ring|inner ring/i, "alu"],
    [/iron nitride/i, "magnetN"],
    [/stator teeth and coils/i, "copper"],
    [/slip ring/i, "brass"],
    [/asic/i, "chip"],
    [/piston$|eccentric|mandrel/i, "brass"],
    [/output flange|rod \(output\)/i, "anodised"],
    [/bath|vessel|chamber|size class|cell$|power unit|accumulator|receiver/i, "housing"],
    [/^fixed mount|fixture|tray|^load$|chuck|torque arm|manifold|pump/i, "dark"],
];

type Slots = (tone: Piece["tone"], index: number) => FinishId;
const all = (id: FinishId): Slots => () => id;
const slots = (...ids: FinishId[]): Slots => (_, i) => ids[Math.min(i, ids.length - 1)] as FinishId;

function byKind(shape: PartShape): Slots {
    switch (shape.component) {
        case "cylinder":
        case "ring":
            return all("steel");
        case "lamination-stack":
            return all("lamination");
        case "winding-coils":
        case "coil":
            return all("copper");
        case "magnet-ring":
        case "arc-segment":
            return slots("magnetN", "magnetS", "alu");
        case "spur-gear":
            return all("gear");
        case "planetary-stage":
            return slots("gearRing", "brass", "gear", "dark");
        case "flexspline":
            return all("spring");
        case "wave-generator":
            return slots("brass", "steel", "ball");
        case "circular-spline":
            return all("gearRing");
        case "cycloid-disc":
            return shape.props.pinsOnly ? slots("ball", "gearRing") : slots("brass", "ball", "gearRing");
        case "ball-screw":
            return (tone, i) => (tone !== "lines" && i > 0 ? "alu" : "steel");
        case "roller-screw":
            if (shape.props.piece === "nut") return all("alu");
            if (shape.props.piece === "rollers") return all("brass");
            return (tone, i) => (tone === "alt" ? "brass" : i > 0 ? "alu" : "steel");
        case "bearing":
            return slots("alu", "alu", "ball");
        case "encoder":
            return shape.props.kind === "magnetic" ? slots("magnetN", "magnetS", "chip", "board") : slots("glass", "chip", "chip");
        case "pcb":
            return (tone, i) => (tone === "alt" ? "chip" : i > 0 ? "plastic" : "board");
        case "housing":
            return all("housing");
        case "bolt":
            return all("bolt");
        case "block":
            return all("dark");
        case "rotor-core":
            if (shape.props.kind === "cage") return slots("lamination", "copper");
            return shape.props.kind === "spoke" ? slots("steel", "ferrite") : all("steel");
        case "grinding-wheel":
        case "finishing-stone":
            return all("abrasive");
        case "hob":
        case "broach":
            return slots("steel", "tool");
        case "grating-disc":
            return slots("glass", "steel");
    }
}

export function finishFor(shape: PartShape, label: string, tone: Piece["tone"], index: number): FinishId {
    const named = shape.component === "housing" || shape.component === "pcb" ? undefined : BY_LABEL.find(([re]) => re.test(label));
    const vessel = shape.component === "housing" ? BY_LABEL.find(([re, id]) => id === "refractory" && re.test(label)) : undefined;
    return (named ?? vessel)?.[1] ?? byKind(shape)(tone, index);
}

// Cutaways cut the bodies that hide something and leave shafts, gears, screws
// and tools whole, the way a drawn section does.
const SECTIONED = new Set(["housing", "ring", "lamination-stack", "winding-coils", "magnet-ring", "bearing", "circular-spline", "flexspline", "rotor-core"]);

export function isSectioned(shape: PartShape, label: string): boolean {
    if (/rotor disc|film|bladder|braid|pouch|electrode$|tundish|barrel|pressed block|sintered/i.test(label)) return true;
    if (shape.component === "cylinder") return (shape.props.bore ?? 0) > shape.props.radius * 0.3;
    if (shape.component === "roller-screw") return shape.props.piece === "nut";
    return SECTIONED.has(shape.component);
}

// Rotors turn with the shaft in a running scene.
export function spinOf(shape: PartShape): number {
    if (shape.component === "magnet-ring") return 1;
    if (shape.component === "rotor-core") return 1;
    return 0;
}
