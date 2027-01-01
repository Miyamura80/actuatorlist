import { isPlaceholder } from "../../../../src/catalog/evidence";
import { COLUMN_MAP, type ColumnDef, tierOf } from "../../lib/columns";
import { ACTUATORS, allUseCases, countryCounts } from "../../lib/data";
import { type Actuator, CATEGORIES, USE_CASE_LABELS } from "../../types";

// Null when the catalog value is only a placeholder.
export const backdrivable = (a: Actuator) => (isPlaceholder(a, "backdrivable") ? null : a.backdrivable);

// The letter each control mode wears in the table, and its name in the panel.
export const CONTROL_MODES: Record<string, string> = {
    P: "Position",
    V: "Velocity",
    T: "Torque",
    M: "MIT mode",
    W: "PWM",
};
const MODE_LETTER: Record<string, string> = {
    position: "P",
    extended_position: "P",
    current_based_position: "P",
    velocity: "V",
    torque: "T",
    current: "T",
    mit: "M",
    pwm: "W",
    duty: "W",
};
export function modeLetters(a: Actuator): string[] {
    return [...new Set((a.control_modes ?? []).flatMap((m) => MODE_LETTER[m] ?? []))];
}

// Sources spell the same bus two ways.
export const buses = (a: Actuator): string[] => (a.comm ?? []).map((c) => (c === "CAN FD" ? "CAN-FD" : c));

export interface FacetOption {
    value: string;
    label: string;
    hue?: number;
    flag?: string;
}

// One question a visitor can narrow by. A part matches when any of its values
// is picked; a part with no published value never does.
export interface Facet {
    // Also the URL parameter.
    key: string;
    title: string;
    values: (a: Actuator) => string[];
    options: FacetOption[];
    // Set when the options are the four levels of a numeric spec.
    column?: ColumnDef;
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const flag = (v: boolean | null) => (v ? ["1"] : []);

function tierFacet(key: string, columnKey: string): Facet {
    const column = COLUMN_MAP[columnKey];
    return {
        key,
        title: column.label,
        column,
        values: (a) => {
            const tier = tierOf(column, a);
            return tier ? [String(tier)] : [];
        },
        options: ["1", "2", "3", "4"].map((value) => ({ value, label: value })),
    };
}

function byCount(values: (a: Actuator) => string[]): FacetOption[] {
    const counts = new Map<string, number>();
    for (const v of ACTUATORS.flatMap(values)) counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts].sort((x, y) => y[1] - x[1]).map(([value]) => ({ value, label: value }));
}

export const MAIN_FACETS: Facet[] = [
    {
        key: "cat",
        title: "Type",
        values: (a) => [a.category],
        options: CATEGORIES.map((c) => ({ value: c.slug, label: c.label, hue: c.hue })),
    },
    tierFacet("price", "price_usd"),
    tierFacet("weight", "weight_g"),
    tierFacet("torque", "peak_torque_nm"),
    tierFacet("speed", "max_speed_rpm"),
];

export const MORE_FACETS: Facet[] = [
    tierFacet("rated", "rated_torque_nm"),
    tierFacet("force", "peak_force_n"),
    tierFacet("density", "torque_density_nm_per_kg"),
    tierFacet("value", "price_per_nm"),
    tierFacet("current", "peak_current_a"),
    tierFacet("power", "power_w"),
    { key: "bus", title: "Bus", values: buses, options: byCount(buses) },
    {
        key: "control",
        title: "Control",
        values: modeLetters,
        options: Object.entries(CONTROL_MODES).map(([value, label]) => ({ value, label })),
    },
    {
        key: "use",
        title: "Use case",
        values: (a) => a.use_cases ?? [],
        options: allUseCases().map((value) => ({
            value,
            label: sentence(USE_CASE_LABELS[value] ?? value.replaceAll("_", " ")),
        })),
    },
    {
        key: "country",
        title: "Country",
        values: (a) => (a.country ? [a.country] : []),
        options: countryCounts().map((c) => ({ value: c.country, label: c.country, flag: c.flag })),
    },
];

// Yes or no features, shown together beside "On the line".
export const FLAG_FACETS: Facet[] = [
    {
        key: "driver",
        title: "Driver built in",
        values: (a) => flag(a.integrated_driver),
        options: [{ value: "1", label: "Driver built in" }],
    },
    {
        key: "backdrivable",
        title: "Backdrivable",
        values: (a) => flag(backdrivable(a)),
        options: [{ value: "1", label: "Backdrivable" }],
    },
];

export const FACETS: Facet[] = [...MAIN_FACETS, ...MORE_FACETS, ...FLAG_FACETS];
