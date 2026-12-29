import type { PartShape } from "../../../../src/supply-chain/scenes/spec";
import type { Piece } from "../parts/geometry";
import type { Grain } from "./surface";

// The site's scheme: greys on black, with cyan kept for the one part a scene
// is about. Materials differ by lightness and shine, never by hue.
//
// What each piece of a part is made of. The scene data only carries shapes
// and labels, so the material follows from the part kind, with the label
// deciding the generic ones (a "cylinder" may be a shaft, a rubber bladder or
// a laser beam).

export interface Finish {
    // Colour, metalness and roughness for the lit looks.
    color: string;
    metal: number;
    rough: number;
    // Tool marks; blasted metal when not given.
    grain?: Grain;
    // A structural shell: glass in the X-ray look, cut open in the section.
    shell?: boolean;
    // Fluids, glass and films: how much light they stop.
    opacity?: number;
    // Lit from within (hot metal, lamps, laser light).
    emits?: number;
}

export const FINISHES = {
    // A motor's case: pale, bead-blasted, clear-anodised aluminium.
    casing: { color: "#a9b0b2", metal: 0.8, rough: 0.42, shell: true, grain: "satin" },
    housing: { color: "#6b7071", metal: 0.9, rough: 0.36, shell: true, grain: "cast" },
    alu: { color: "#a8b0b2", metal: 1, rough: 0.34, shell: true, grain: "turned" },
    steel: { color: "#c3ccce", metal: 1, rough: 0.22, grain: "turned" },
    ball: { color: "#eef9f9", metal: 1, rough: 0.08, grain: "none" },
    lamination: { color: "#757a7b", metal: 0.9, rough: 0.48, shell: true, grain: "sheets" },
    dark: { color: "#454849", metal: 0.7, rough: 0.5, shell: true, grain: "satin" },
    copper: { color: "#8f9698", metal: 1, rough: 0.3, grain: "satin" },
    magnetN: { color: "#e1ecef", metal: 0.35, rough: 0.34, grain: "turned" },
    magnetS: { color: "#3d4041", metal: 0.95, rough: 0.2, grain: "turned" },
    ferrite: { color: "#353839", metal: 0.25, rough: 0.7, grain: "cast" },
    gear: { color: "#bbc4c6", metal: 1, rough: 0.26, grain: "turned" },
    gearRing: { color: "#808688", metal: 1, rough: 0.34, shell: true, grain: "turned" },
    brass: { color: "#a0a8aa", metal: 1, rough: 0.24, grain: "turned" },
    spring: { color: "#b4bcbe", metal: 1, rough: 0.18, grain: "turned" },
    tool: { color: "#b4bcbe", metal: 1, rough: 0.28, grain: "turned" },
    board: { color: "#373a3b", metal: 0.1, rough: 0.45, grain: "satin" },
    chip: { color: "#868c8e", metal: 0.3, rough: 0.28, grain: "satin" },
    plastic: { color: "#d8e2e5", metal: 0, rough: 0.5, grain: "satin" },
    bolt: { color: "#2b2e2f", metal: 0.8, rough: 0.34, grain: "turned" },
    abrasive: { color: "#5c6061", metal: 0, rough: 0.95, grain: "rough" },
    rubber: { color: "#2a2c2d", metal: 0, rough: 0.8, shell: true, grain: "satin" },
    fibre: { color: "#ccd6d9", metal: 0, rough: 0.55, grain: "satin" },
    film: { color: "#8f9698", metal: 0, rough: 0.3, opacity: 0.72, grain: "none" },
    glass: { color: "#bfc8ca", metal: 0.1, rough: 0.05, opacity: 0.42, grain: "none" },
    aqueous: { color: "#353839", metal: 0, rough: 0.12, opacity: 0.78, grain: "none" },
    organic: { color: "#737879", metal: 0, rough: 0.12, opacity: 0.82, grain: "none" },
    refractory: { color: "#505455", metal: 0, rough: 0.85, shell: true, grain: "rough" },
    rockA: { color: "#696e6f", metal: 0, rough: 1, grain: "rough" },
    rockB: { color: "#525657", metal: 0, rough: 1, grain: "rough" },
    rockC: { color: "#3f4243", metal: 0, rough: 1, grain: "rough" },
    ore: { color: "#2e3031", metal: 0, rough: 1, grain: "rough" },
    paint: { color: "#ccd6d9", metal: 0.1, rough: 0.4, grain: "satin" },
    alloy: { color: "#8b9294", metal: 0.9, rough: 0.42, grain: "cast" },
    light: { color: "#7de6e2", metal: 0, rough: 0.3, emits: 1.6, grain: "none" },
    anodised: { color: "#b2babc", metal: 0.9, rough: 0.3, grain: "turned" },
} satisfies Record<string, Finish>;

export type FinishId = keyof typeof FINISHES;
export const finish = (id: FinishId): Finish => FINISHES[id];

export const CYAN = "#7de6e2";
export const CORE_CYAN = "#c3fffd";

// The same material, anodised: dark materials turn deep teal, so a part made
// of several still shows them.
export function accented(f: Finish): Finish {
    const strength = Math.min(1, Math.max(0.24, Number.parseInt(f.color.slice(3, 5), 16) / 140));
    const tint = `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(CYAN.slice(i, i + 2), 16) * strength).toString(16).padStart(2, "0")).join("")}`;
    return { ...f, color: tint, metal: Math.max(0.55, Math.min(0.8, f.metal)), rough: Math.min(0.5, Math.max(0.28, f.rough)) };
}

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
            return (tone) => (tone === "alt" ? "bolt" : "casing");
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
    if (shape.component === "cylinder" && tone === "alt") return "bolt";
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
