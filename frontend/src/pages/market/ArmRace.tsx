import { type CSSProperties, useState } from "react";
import { ProjectedTag } from "../../components/market/Projected";
import { InfoTip } from "../../components/ui/InfoTip";
import { AI_ARMS_NOTE, ARM_PRICE_NOTE, ARM_RACE, ARM_SHARE_NOTE, type FlowView, armShareNeeded, armsTotal, formatCount, humanoidTotal, roughUsd } from "../../../../src/market";
import { FILL } from "./fills";
import type { Metric } from "./metric";

// Halfway: a place to start, with nothing published to start from.
const START = 50;
const VIEW = ARM_RACE[0] as FlowView;

// Set how many robot arms run AI, and see which humanoid forecasts they pass.
export function ArmRace({ metric }: { metric: Metric }) {
    const [share, setShare] = useState(START);
    const text = metric === "usd" ? roughUsd : (v: number) => formatCount(v);
    const arms = (armsTotal(VIEW, metric) * share) / 100;
    const max = Math.max(armsTotal(VIEW, metric), ...ARM_RACE.map((v) => humanoidTotal(v, metric)));
    const passed = ARM_RACE.filter((v) => arms > humanoidTotal(v, metric)).length;
    const result = `ahead of ${passed} of ${ARM_RACE.length} humanoid forecasts`;
    const bar = (value: number, hue: string) => (
        <span className="ma-race-bar is-projected">
            <i className="ma-seg" style={{ width: `${(value / max) * 100}%`, "--hue": hue } as CSSProperties} />
        </span>
    );
    return (
        <div className="ma-race">
            <div className="ma-head">
                <h3 id="ma-race">If only some arms run AI</h3>
                <InfoTip label="About this comparison">
                    <span>{ARM_SHARE_NOTE}</span>
                    <span>{AI_ARMS_NOTE}</span>
                    <span>The arms are IFR's 2029 forecast for factory robots. The humanoids are each publisher's forecast for 2030.</span>
                </InfoTip>
                <ProjectedTag>What if</ProjectedTag>
            </div>
            <label htmlFor="ma-arm-share">
                Share of new robot arms running AI around 2030 <output htmlFor="ma-arm-share">{share}%</output>
            </label>
            <div className="ma-track">
                <input id="ma-arm-share" type="range" min={0} max={100} step={1} value={share} aria-valuetext={`${share}%: ${text(arms)}, ${result}`} onChange={(e) => setShare(Number(e.currentTarget.value))} />
            </div>
            <ul aria-labelledby="ma-race">
                <li>
                    <span>AI robot arms, IFR</span>
                    {bar(arms, FILL.cobot)}
                    <b>{text(arms)}</b>
                    <small>{result}</small>
                </li>
                {ARM_RACE.map((v) => {
                    const needed = armShareNeeded(v, metric);
                    // Rounded up, so that the share it names is always enough.
                    const from = Math.floor(needed * 100) + 1;
                    return (
                        <li key={v.id} className={arms > humanoidTotal(v, metric) ? "is-passed" : undefined}>
                            <span>Humanoids, {v.publisher}</span>
                            {bar(humanoidTotal(v, metric), FILL.humanoid)}
                            <b>{text(humanoidTotal(v, metric))}</b>
                            <small>{from <= 100 ? `arms pass at ${from}%` : "ahead of all arms"}</small>
                        </li>
                    );
                })}
            </ul>
            {metric === "usd" && <p className="ma-note">{ARM_PRICE_NOTE}</p>}
        </div>
    );
}
