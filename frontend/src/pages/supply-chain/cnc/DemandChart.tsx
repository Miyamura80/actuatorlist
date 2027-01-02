import { useState } from "react";
import { formatUsd } from "../../../../../src/market/format";
import { DEMAND, NC_SHARE, RATE_NOTE, changeText, pointUsd, publishedText } from "../../../../../src/supply-chain/cnc";
import { InfoTip } from "../../../components/ui/InfoTip";
import { Switch } from "../../../components/ui/Switch";
import { Refs } from "./refs";

const [JAPAN, WORLD] = DEMAND;

// One bar per year; the pressed one is read out above the chart.
export function DemandChart() {
    const [world, setWorld] = useState(false);
    const [year, setYear] = useState<number | null>(null);
    const series = world ? WORLD : JAPAN;
    const shown = series.points.find((p) => p.year === year) ?? series.points[series.points.length - 1];
    if (!shown) return null;
    const max = Math.max(...series.points.map((p) => pointUsd(series, p)));
    const published = publishedText(series, shown);
    const change = changeText(series, shown);
    return <section className="cnc-section" aria-labelledby="cnc-demand">
        <div className="cnc-head">
            <h2 id="cnc-demand">Demand by year</h2>
            <InfoTip label="About this demand chart">
                <span>All machine tools, as nobody counts CNC alone every year. {(NC_SHARE.value * 100).toFixed(1)}% of what Japan made in 2024 was CNC, by value.</span>
                <span>{series.note}</span>
                {!world && <span>{RATE_NOTE}</span>}
            </InfoTip>
            <Switch label="Show demand for" options={[JAPAN.label, WORLD.label]} on={world} onChange={setWorld} />
        </div>
        <p className="cnc-sub">{series.title}, US$ billion</p>
        <p className="cnc-read" aria-live="polite">
            <b>{formatUsd(pointUsd(series, shown))}</b>
            <span>{shown.months ? `${shown.months} ${shown.year}` : shown.year}<Refs ids={shown.sources} /></span>
            {change && <span>{change}</span>}
            {published && <span>{published}</span>}
        </p>
        <ol className="cnc-bars">
            {series.points.map((p) => {
                const usd = pointUsd(series, p);
                return <li key={p.year}>
                    <button type="button" aria-pressed={p === shown} aria-label={`${p.year}: ${formatUsd(usd)}${p.months ? `, ${p.months}` : ""}`}
                        onClick={() => setYear(p.year)} onPointerEnter={(e) => e.pointerType === "mouse" && setYear(p.year)}>
                        <b>{(usd / 1e9).toFixed(world ? 0 : 1)}</b>
                        <i className={p.months ? "is-partial" : undefined} style={{ height: `calc((100% - 24px) * ${usd / max})` }} />
                        <small>{p.year}{p.months && <em>to Nov</em>}</small>
                    </button>
                </li>;
            })}
        </ol>
    </section>;
}
