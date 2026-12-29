import { COLUMN_MAP } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import type { Actuator, SortDir } from "../../types";
import { AXES, type AxisKey, DEFAULT_AXIS } from "./axes";
import { backdrivable, FACETS } from "./facets";

export interface CatalogSort {
    key: string;
    dir: SortDir;
}

export interface CatalogState {
    search: string;
    // Facet key to the values picked in it. Facets with nothing picked are absent.
    picks: Record<string, string[]>;
    // Only the table: hide everything the best line beats.
    lineOnly: boolean;
    axis: AxisKey;
    // Figures instead of icon levels.
    raw: boolean;
    // null is the page's own order: the line first, then by torque.
    sort: CatalogSort | null;
    selected: Actuator | null;
}

export const DEFAULT_STATE: CatalogState = {
    search: "",
    picks: {},
    lineOnly: false,
    axis: DEFAULT_AXIS,
    raw: false,
    sort: null,
    selected: null,
};

// The numeric columns plus the two yes or no ones.
const SORT_VALUES = new Map<string, (a: Actuator) => number | null>([
    ...Object.values(COLUMN_MAP).map((c) => [c.key, c.value] as const),
    ["integrated_driver", (a) => (a.integrated_driver == null ? null : Number(a.integrated_driver))],
    ["backdrivable", (a) => { const v = backdrivable(a); return v == null ? null : Number(v); }],
]);
export const sortValue = (key: string) => SORT_VALUES.get(key) ?? (() => null);

export function matchesPicks(a: Actuator, picks: CatalogState["picks"]): boolean {
    return FACETS.every((f) => {
        const picked = picks[f.key];
        return !picked?.length || f.values(a).some((v) => picked.includes(v));
    });
}

export function togglePick(picks: CatalogState["picks"], key: string, value: string): CatalogState["picks"] {
    const { [key]: old = [], ...rest } = picks;
    const next = old.includes(value) ? old.filter((v) => v !== value) : [...old, value];
    return next.length ? { ...rest, [key]: next } : rest;
}

// How many questions are answered, for the badge on the Filter button.
export const filterCount = (s: CatalogState) => Object.keys(s.picks).length + Number(s.lineOnly);

// Values no part has are dropped, so a stale or hand-edited URL still works.
const KNOWN = new Map(
    FACETS.map((f) => [f.key, new Set([...ACTUATORS.flatMap(f.values), ...f.options.map((o) => o.value)])]),
);

export function stateFromQuery(query: string): CatalogState {
    const p = new URLSearchParams(query);
    const picks: CatalogState["picks"] = {};
    for (const [key, known] of KNOWN) {
        const picked = new Set((p.get(key) ?? "").split(",").filter((v) => known.has(v)));
        if (picked.size) picks[key] = [...picked];
    }
    // Links from the old list left its default sort, torque density, out.
    const sort = p.get("sort") ?? (p.has("dir") ? "torque_density_nm_per_kg" : "");
    const axis = AXES.find((x) => x.key === p.get("vs"))?.key;
    return {
        search: p.get("q") ?? "",
        picks,
        lineOnly: p.get("line") === "1",
        axis: axis ?? DEFAULT_AXIS,
        raw: p.get("raw") === "1",
        sort: SORT_VALUES.has(sort) ? { key: sort, dir: p.get("dir") === "asc" ? "asc" : "desc" } : null,
        selected: ACTUATORS.find((a) => a.id === p.get("sel")) ?? null,
    };
}

// "view" and "by" belonged to the old gallery and list switch.
const OWN_KEYS = ["q", "vs", "line", "raw", "sort", "dir", "sel", "view", "by", ...FACETS.map((f) => f.key)];

// The page URL for a state. Defaults are left out; ?compare, unknown keys and
// the hash pass through untouched.
export function urlFor(s: CatalogState, from: Pick<Location, "pathname" | "search" | "hash">): string {
    const p = new URLSearchParams(from.search);
    for (const key of OWN_KEYS) p.delete(key);
    if (s.search) p.set("q", s.search);
    for (const [key, picked] of Object.entries(s.picks)) p.set(key, picked.join(","));
    if (s.lineOnly) p.set("line", "1");
    if (s.axis !== DEFAULT_AXIS) p.set("vs", s.axis);
    if (s.raw) p.set("raw", "1");
    if (s.sort) {
        p.set("sort", s.sort.key);
        if (s.sort.dir === "asc") p.set("dir", "asc");
    }
    if (s.selected) p.set("sel", s.selected.id);
    const q = p.toString();
    return `${from.pathname}${q ? `?${q}` : ""}${from.hash}`;
}
