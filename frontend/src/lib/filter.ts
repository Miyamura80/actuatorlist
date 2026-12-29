import type { Actuator, CategorySlug, SortDir } from "../types";
import { COLUMN_MAP } from "./columns";

export interface FilterState {
    search: string;
    categories: Set<CategorySlug>;
    sortKey: string;
    sortDir: SortDir;
}

export const DEFAULT_FILTERS: FilterState = {
    search: "",
    categories: new Set(),
    sortKey: "torque_density_nm_per_kg",
    sortDir: "desc",
};

// Every word typed has to appear in the name, maker, type or notes.
export function matchesSearch(a: Actuator, q: string): boolean {
    if (!q) return true;
    const hay = `${a.name} ${a.brand} ${a.category} ${(a.notes ?? "")}`.toLowerCase();
    return q
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .every((term) => hay.includes(term));
}

export function applyFilters(list: Actuator[], f: FilterState): Actuator[] {
    const col = COLUMN_MAP[f.sortKey];
    const filtered = list.filter(
        (a) =>
            matchesSearch(a, f.search) &&
            (f.categories.size === 0 || f.categories.has(a.category)),
    );

    return col ? sortNullsLast(filtered, col.value, f.sortDir) : filtered;
}

// Unpublished figures go to the bottom whichever way the list is sorted.
export function sortNullsLast<T>(list: T[], value: (row: T) => number | null, dir: SortDir): T[] {
    const sign = dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
        const va = value(a);
        const vb = value(b);
        if (va == null || vb == null) return Number(va == null) - Number(vb == null);
        return (va - vb) * sign;
    });
}
