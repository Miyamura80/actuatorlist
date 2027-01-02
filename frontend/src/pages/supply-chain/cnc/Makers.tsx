import { useState } from "react";
import { countryFlag, countryName } from "../../../../../src/country-flag";
import { formatUsd, roughUsd } from "../../../../../src/market/format";
import { CNC_MAKERS, type CncMaker, RATE_NOTE, cncRevenue, cncShare, cncUsd, nativeText, revenueUsd, shareText } from "../../../../../src/supply-chain/cnc";
import { BarChart } from "../../../components/BarChart";
import { CompanyLogo } from "../../../components/CompanyLogo";
import { Flag } from "../../../components/Flag";
import { InfoTip } from "../../../components/ui/InfoTip";
import { SpecSwitch } from "../../../components/ui/Switch";
import { TierSwap } from "../../../components/ui/Tier";
import { Refs } from "./refs";

// Revenue in four steps, in billions of dollars.
const STEPS = [0.5, 1, 2] as const;
const level = (usd: number) => 1 + STEPS.filter((s) => usd >= s * 1e9).length;

const BARS = CNC_MAKERS.flatMap((m) => {
    const value = cncUsd(m);
    return value === null ? [] : [{
        id: m.id, name: m.name, maker: m.name, value, display: `${m.upTo ? "≤" : ""}${roughUsd(value)}`,
        flag: countryFlag(m.country), country: countryName(m.country), color: "var(--cyan-dim)",
        title: `${m.name}, ${countryName(m.country)}: ${m.upTo ? "up to " : ""}${roughUsd(value)} from CNC machines`,
    }];
});
const UNPUBLISHED = CNC_MAKERS.filter((m) => m.revenue === null).map((m) => m.name);

// The makers by what they earn from CNC machines.
export function MakersChart() {
    return <section className="cnc-section" aria-labelledby="cnc-makers">
        <div className="cnc-head">
            <h2 id="cnc-makers">Main makers</h2>
            <InfoTip label="About these makers">
                <span>Yearly revenue from CNC machines, latest year found. Periods differ by company.</span>
                <span>Where machine tools are the whole business, service and parts are included.</span>
                <span>{RATE_NOTE}</span>
            </InfoTip>
        </div>
        <p className="cnc-sub">Revenue from CNC machines. Not drawn: {UNPUBLISHED.join(", ")}, which publishes none.</p>
        <div className="chart-scroll"><BarChart items={BARS} logos label="Revenue from CNC machines by maker" /></div>
    </section>;
}

type Key = "cnc" | "total" | "share";
const SORT: Record<Key, (m: CncMaker) => number> = {
    cnc: (m) => cncUsd(m) ?? -1,
    total: (m) => revenueUsd(m) ?? -1,
    share: cncShare,
};
const HEADS: [Key, string][] = [["share", "CNC share of revenue"], ["cnc", "CNC revenue"], ["total", "Total revenue"]];

function Money({ usd, billions, maker, raw }: { usd: number | null; billions: number | null; maker: CncMaker; raw: boolean }) {
    if (usd === null || billions === null) return <span className="ac-nil">not published</span>;
    const figure = maker.currency === "USD" ? formatUsd(usd) : `${roughUsd(usd)} · ${nativeText(billions, maker.currency)}`;
    return raw ? figure : <TierSwap icon="usd" level={level(usd)}>{figure}</TierSwap>;
}

// How much of each maker's revenue is CNC machines.
export function ShareTable() {
    const [raw, setRaw] = useState(false);
    const [sort, setSort] = useState<Key>("cnc");
    const rows = [...CNC_MAKERS].sort((a, b) => SORT[sort](b) - SORT[sort](a));
    return <section className="cnc-section" aria-labelledby="cnc-share">
        <div className="cnc-head">
            <h2 id="cnc-share">How much of each company is CNC</h2>
            <InfoTip label="About these shares">
                <span>~100%: machine tools are the whole business, service and parts included, and the company reports no split.</span>
                <span>≤: the segment also holds other products, so this is the most it can be.</span>
                <span>$ under $0.5B, $$ to $1B, $$$ to $2B, $$$$ above.</span>
            </InfoTip>
            <SpecSwitch raw={raw} onRaw={setRaw} />
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard */}
        <div className="cnc-table" role="region" aria-labelledby="cnc-share" tabIndex={0}>
            <table>
                <thead><tr>
                    <th scope="col">Company</th>
                    {HEADS.map(([key, label]) => <th key={key} scope="col" aria-sort={sort === key ? "descending" : undefined}>
                        <button type="button" onClick={() => setSort(key)}>{label}{sort === key && <i aria-hidden="true"> ↓</i>}</button>
                    </th>)}
                    <th scope="col">What counts</th>
                    <th scope="col">Year to</th>
                </tr></thead>
                <tbody>
                    {rows.map((m) => <tr key={m.id}>
                        <th scope="row"><span className="cnc-maker"><CompanyLogo name={m.name} size={28} /><span>{m.name}</span><Flag code={m.country} /></span></th>
                        <td><span className="cnc-share">
                            <span className={`cnc-share-bar${m.cnc === "all" || m.upTo ? " is-loose" : ""}`}><i style={{ width: `${cncShare(m) * 100}%` }} /></span>
                            <b>{shareText(m)}</b>
                        </span></td>
                        <td><Money usd={cncUsd(m)} billions={cncRevenue(m)} maker={m} raw={raw} /></td>
                        <td><Money usd={revenueUsd(m)} billions={m.revenue} maker={m} raw={raw} /></td>
                        <td className="cnc-counts">{m.counts}<Refs ids={m.sources} /></td>
                        <td className="cnc-period">{m.year}</td>
                    </tr>)}
                </tbody>
            </table>
        </div>
    </section>;
}
