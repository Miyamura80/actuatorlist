import { METAL_IDS, type MetalId } from "../../../../../src/supply-chain/metals/elements";

// /metals keeps its pick in the URL so a view can be linked: ?element=dy

export interface MetalsState {
    element: MetalId;
}

export const DEFAULT_STATE: MetalsState = { element: "nd" };

const pick = <T extends string>(all: readonly T[], v: string | null, fallback: T): T =>
    (all as readonly string[]).includes(v ?? "") ? (v as T) : fallback;

export function readState(search: string): MetalsState {
    const q = new URLSearchParams(search);
    return {
        element: pick(METAL_IDS, q.get("element")?.toLowerCase() ?? null, DEFAULT_STATE.element),
    };
}

// Params old links carry from the stage and grade pickers this page used to
// have.
const RETIRED = ["stage", "chain", "grade"];

// Defaults and retired params stay out of the URL; unrelated ones are kept.
export function writeState(search: string, s: MetalsState): string {
    const q = new URLSearchParams(search);
    for (const key of ["element", ...RETIRED]) q.delete(key);
    if (s.element !== DEFAULT_STATE.element) q.set("element", s.element);
    const out = q.toString();
    return out ? `?${out}` : "";
}
