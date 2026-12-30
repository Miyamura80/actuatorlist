import { useState } from "react";
import { resolveBrand } from "../../../src/brands";
import { isRankable } from "../../../src/catalog/evidence";
import type { Actuator } from "../types";
import { colorForBrand } from "../lib/brands";
import { BarChart } from "./BarChart";
import type { BarItem } from "./BarChart";
import { BrandGlyph } from "./BrandGlyph";
import { HeatHighlight } from "./highlights/HeatHighlight";
import { SdkHighlight } from "./highlights/SdkHighlight";
import { Fold } from "./ui/Fold";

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

// The company that made it: a rebadged product names its OEM in the catalog
// brand, as in "Waveshare (Feetech OEM)".
function makerOf(brand: string): string {
    const maker = brand.match(/\((.+) OEM\)/)?.[1] ?? brand;
    return resolveBrand(maker)?.name ?? maker;
}

function toItems(list: Actuator[], metric: (a: Actuator) => number, fmt: (v: number) => string): BarItem[] {
    return list.map((a) => ({
        id: a.id,
        name: a.name,
        value: metric(a),
        display: fmt(metric(a)),
        flag: a.country_flag,
        color: colorForBrand(a.brand),
        maker: makerOf(a.brand),
        country: a.country,
    }));
}

function SlidersIcon() {
    return (
        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M1 4.5h7M12 4.5h3M1 11.5h3M8 11.5h7" />
            <circle cx="10" cy="4.5" r="2" />
            <circle cx="6" cy="11.5" r="2" />
        </svg>
    );
}

export function HighlightCards({ actuators, onSelect }: Props) {
    const [showCountry, setShowCountry] = useState(false);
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
            sub: "Peak N·m per kg · higher is better",
            items: density,
        },
        {
            key: "peak",
            title: "Peak torque",
            sub: "Output N·m · higher is better",
            items: peak,
        },
        {
            key: "value",
            title: "Value",
            sub: "USD per peak N·m · lower is better",
            items: value,
        },
    ];

    return (
        <>
            <div className="hi-title">
                <h2 className="block-title">
                    <BrandGlyph className="block-tag" />
                    Highlights
                </h2>
                <Fold title={<><SlidersIcon />Advanced</>} className="fold-compact">
                    <label className="hi-country">
                        <input
                            type="checkbox"
                            checked={showCountry}
                            onChange={(e) => setShowCountry(e.target.checked)}
                        />
                        Show country
                    </label>
                </Fold>
            </div>
            <div className="highlights">
                {cards.map((c) => (
                    <section className="hi-card" key={c.key}>
                        <div className="hi-head">
                            <BrandGlyph className="hi-tag" />
                            <div>
                                <h3>{c.title}</h3>
                                <p>{c.sub}</p>
                            </div>
                        </div>
                        <div className="hi-chart">
                            <BarChart items={c.items} onSelect={onSelect} logos flags={showCountry} label={c.title} />
                        </div>
                    </section>
                ))}
                <HeatHighlight />
                <SdkHighlight />
            </div>
        </>
    );
}
