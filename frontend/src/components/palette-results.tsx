import { makerOf } from "../../../src/brands";
import { ACTUATORS } from "../lib/data";
import { ROBOTS } from "../lib/robots";
import { CATEGORY_MAP } from "../types";
import { ActuatorIcon, RobotIcon } from "./PaletteIcons";
import { CompanyLogo } from "./CompanyLogo";

// What the command palette searches. It holds the catalog, so CommandPalette
// loads it when the palette first opens.

// One searchable entry. `to` is the item's canonical deeplink; `hay` is the
// pre-lowercased text every query term must match.
export interface Item {
    key: string;
    kind: "actuator" | "robot";
    name: string;
    sub: string;
    brand: string;
    to: string;
    hay: string;
}

const MAX_RESULTS = 40;

function buildItems(): Item[] {
    const robots: Item[] = ROBOTS.map((r) => ({
        key: `robot:${r.id}`,
        kind: "robot",
        name: r.name,
        sub: r.brand,
        brand: r.brand,
        to: `/robots#${r.id}`,
        hay: `${r.name} ${r.brand} ${r.kind.replace("_", " ")} ${r.country ?? ""}`.toLowerCase(),
    }));
    const actuators: Item[] = ACTUATORS.map((a) => ({
        key: `actuator:${a.id}`,
        kind: "actuator",
        name: a.name,
        sub: `${a.brand} · ${CATEGORY_MAP[a.category]?.label ?? a.category}`,
        brand: makerOf(a.brand),
        to: `/actuators?sel=${encodeURIComponent(a.id)}`,
        hay: `${a.name} ${a.brand} ${a.category} ${CATEGORY_MAP[a.category]?.label ?? ""} ${a.notes ?? ""}`.toLowerCase(),
    }));
    // Robots first (small, curated set), then the actuator catalog.
    return [...robots, ...actuators];
}

let items: Item[] | undefined;

export function match(query: string): Item[] {
    items ??= buildItems();
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, MAX_RESULTS);
    const terms = q.split(/\s+/).filter(Boolean);
    return items
        .filter((it) => terms.every((t) => it.hay.includes(t)))
        .slice(0, MAX_RESULTS);
}

// One result's content, inside the palette's own button.
export function PaletteResult({ it }: { it: Item }) {
    return (
        <>
            <span
                className="cmdk-kind"
                data-kind={it.kind}
                title={it.kind === "robot" ? "Robot" : "Actuator"}
            >
                {it.kind === "robot" ? (
                    <RobotIcon size={20} />
                ) : (
                    <ActuatorIcon size={18} />
                )}
            </span>
            <span className="cmdk-item-text">
                <span className="cmdk-name">{it.name}</span>
                <span className="cmdk-sub">
                    <CompanyLogo name={it.brand} size={14} />
                    {it.sub}
                </span>
            </span>
            <span className="cmdk-go" aria-hidden="true">
                ↵
            </span>
        </>
    );
}
