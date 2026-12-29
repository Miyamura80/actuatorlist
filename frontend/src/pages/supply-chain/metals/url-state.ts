import { GRADE_IDS, type GradeId } from "../../../../../src/supply-chain/metals/grades";
import { METAL_IDS, type MetalId } from "../../../../../src/supply-chain/metals/elements";

// /metals keeps its picks in the URL so a view can be linked:
// ?element=dy&grade=uh

export interface MetalsState {
    element: MetalId;
    grade: GradeId;
}

export const DEFAULT_STATE: MetalsState = { element: "nd", grade: "sh" };

const pick = <T extends string>(all: readonly T[], v: string | null, fallback: T): T =>
    (all as readonly string[]).includes(v ?? "") ? (v as T) : fallback;

export function readState(search: string): MetalsState {
    const q = new URLSearchParams(search);
    return {
        element: pick(METAL_IDS, q.get("element")?.toLowerCase() ?? null, DEFAULT_STATE.element),
        grade: pick(GRADE_IDS, q.get("grade")?.toLowerCase() ?? null, DEFAULT_STATE.grade),
    };
}

// Params old links carry from the stage picker this page used to have.
const RETIRED = ["stage", "chain"];

// Defaults and retired params stay out of the URL; unrelated ones are kept.
export function writeState(search: string, s: MetalsState): string {
    const q = new URLSearchParams(search);
    for (const key of ["element", "grade", ...RETIRED]) q.delete(key);
    const set = (key: string, value: string, fallback: string) => {
        if (value !== fallback) q.set(key, value);
    };
    set("element", s.element, DEFAULT_STATE.element);
    set("grade", s.grade, DEFAULT_STATE.grade);
    const out = q.toString();
    return out ? `?${out}` : "";
}
