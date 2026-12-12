import { isRankable } from "../../../src/catalog/evidence";
import type { Actuator } from "../types";
import { colorForBrand } from "../lib/brands";
import { BarChart } from "./BarChart";
import type { BarItem } from "./BarChart";
import { useState } from "react";

interface Props {
    actuators: Actuator[];
    onSelect: (id: string) => void;
}

// Same rule as the server rankings (isRankable): verified actuators only, no
// bare gearboxes. The leaderboard table below still lists every entry.
function topBy(
    list: Actuator[],
    metric: (a: Actuator) => number | null,
    dir: "desc" | "asc",
    n: number,
): Actuator[] {
    return list
        .filter((a) => isRankable(a) && metric(a) != null)
        .sort((a, b) => {
            const va = metric(a) as number;
            const vb = metric(b) as number;
            return dir === "desc" ? vb - va : va - vb;
        })
        .slice(0, n);
}

function toItems(list: Actuator[], metric: (a: Actuator) => number, fmt: (v: number) => string): BarItem[] {
    return list.map((a) => ({
        id: a.id,
        name: a.name,
        value: metric(a),
        display: fmt(metric(a)),
        flag: a.country_flag,
        color: colorForBrand(a.brand),
    }));
}

export function HighlightCards({ actuators, onSelect }: Props) {
    const density = toItems(
        topBy(actuators, (a) => a.torque_density_nm_per_kg, "desc", 10),
        (a) => a.torque_density_nm_per_kg as number,
        (v) => `${Math.round(v)}`,
    );
    const peak = toItems(
        topBy(actuators, (a) => a.peak_torque_nm, "desc", 10),
        (a) => a.peak_torque_nm as number,
        (v) => `${Math.round(v)}`,
    );
    const value = toItems(
        topBy(actuators, (a) => a.price_per_nm, "asc", 10),
        (a) => a.price_per_nm as number,
        (v) => `$${v.toFixed(1)}`,
    );

    const cards = [
        {
            key: "density",
            title: "Torque density",
            unit: "N·m/kg",
            icon: "M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M5 12h2m5-7v2m5 5h2",
            items: density,
        },
        {
            key: "peak",
            title: "Peak torque",
            unit: "N·m",
            icon: "M20 9a8.5 8.5 0 1 0 0 6M20 4v5h-5M12 8l-3 5h5l-3 4",
            items: peak,
        },
        {
            key: "value",
            title: "Value",
            unit: "/ peak N·m",
            icon: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15 9c-1-2-6-2-6 .8 0 3.2 6 1 6 4.3 0 2.6-5 3-6 .7M12 6v12",
            items: value,
        },
    ];

    return (
        <div className="highlights">
            {cards.map(({ key, ...card }) => (
                <RankingCard key={key} {...card} lower={key === "value"} onSelect={onSelect} />
            ))}
        </div>
    );
}

interface RankingProps {
    title: string;
    unit: string;
    icon: string;
    lower: boolean;
    items: BarItem[];
    onSelect: Props["onSelect"];
}

function RankingCard({ title, unit, icon, lower, items, onSelect }: RankingProps) {
    const [rank, setRank] = useState(0);
    const item = items[rank] ?? items[0];
    return (
        <section className="hi-card">
            <div className="hi-head">
                <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"
                    stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinejoin="round">
                    <path d={icon} />
                </svg>
                <h3>{title}</h3>
                <span className="hi-direction">{lower ? "↓ Lower" : "↑ Higher"} is better</span>
            </div>
            {item && (
                <button type="button" className="hi-reading" onClick={() => onSelect(item.id)}>
                    <strong>{item.display}</strong>
                    <span>{unit}</span>
                    <span className="hi-model">{item.name}</span>
                    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 13 13 3M4 3h9v9" fill="none" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                </button>
            )}
            <div className="hi-chart">
                <BarChart items={items} onSelect={onSelect} onPreview={setRank} />
            </div>
        </section>
    );
}
