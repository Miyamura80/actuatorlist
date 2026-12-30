import { useEffect, useState } from "react";
import { BENCHMARKS_AS_OF, BENCHMARKS_PATH, type BenchmarkRun, INDEPENDENCE_LABEL, runKey } from "../../../../src/benchmarks";
import { HEAT_PATH, HEAT_TITLE, allMakerTests, conditionRows, heatLeftOut, heatRuns, heldFor, leftOutReason } from "../../../../src/benchmarks/heat";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { runHref } from "../../components/benchmarks/charts";
import type { TorqueUnit } from "../../components/benchmarks/thermal-plot";
import { ActuatorLogo } from "../../components/logos/ActuatorLogo";
import { Fold } from "../../components/ui/Fold";
import { InfoTip } from "../../components/ui/InfoTip";
import { Switch } from "../../components/ui/Switch";
import { HeatChart, nameOf } from "./HeatChart";
import "../tools.css";
import "../../components/benchmarks/benchmarks.css";
import "./heat-curves.css";

function Actuator({ run }: { run: BenchmarkRun }) {
    return <a className="with-logo" href={`/actuators/${run.actuatorId}`}><ActuatorLogo id={run.actuatorId} />{nameOf(run.actuatorId)}</a>;
}

function Conditions() {
    const runs = heatRuns();
    const heads = runs[0] ? conditionRows(runs[0]).map(([label]) => label) : [];
    return <table className="hc-table">
        <thead><tr><th scope="col">Actuator</th>{heads.map((h) => <th key={h} scope="col">{h}</th>)}<th scope="col">Source</th><th scope="col">Method</th></tr></thead>
        <tbody>
            {runs.map((run) => <tr key={runKey(run)}>
                <th scope="row"><Actuator run={run} /></th>
                {conditionRows(run).map(([label, value]) => <td key={label} data-label={label} className={value === "not stated" ? "is-unknown" : ""}>{value}</td>)}
                <td data-label="Source">{run.source ? <a href={run.source.url} title={run.source.title}>{run.independence === "vendor" ? "Maker's document" : INDEPENDENCE_LABEL[run.independence]}</a> : `@${run.submitter ?? "unknown"}`}</td>
                <td data-label="Method"><a href={runHref(run)}>Test notes</a></td>
            </tr>)}
        </tbody>
    </table>;
}

function LeftOut() {
    return <ul className="hc-out">
        {heatLeftOut().map((run) => <li key={runKey(run)}>
            <Actuator run={run} />
            <p>{leftOutReason(run)}</p>
            <p className="bm-mono">{(run.thermal ?? []).map((p) => <span key={p.torqueNm}>{p.torqueNm} N·m {p.tToLimitS === null ? "held" : heldFor(run, p).replace("for ", "")}</span>)}</p>
            {run.source ? <a href={run.source.url}>{run.source.title}</a> : null}
        </li>)}
    </ul>;
}

// /heat-curves: how long each actuator held each torque before its heat limit.
export function HeatCurves({ menuOpen = false }: { menuOpen?: boolean }) {
    const [unit, setUnit] = useState<TorqueUnit>("nm");
    useEffect(() => {
        const prev = document.title;
        document.title = HEAT_TITLE;
        return () => { document.title = prev; };
    }, []);
    const left = heatLeftOut().length;
    return <div className="tool-page hc-page">
        <PublicHeader path={HEAT_PATH} initialOpen={menuOpen} />
        <main className="tool-main">
            <header className="hc-head">
                <h1>{HEAT_TITLE}</h1>
                <p className="tool-lede">How long an actuator holds a torque before it gets too hot.</p>
            </header>
            <div className="hc-bar">
                <div className="hc-status">
                    <span className="bm-badge">{allMakerTests() ? "Maker-published" : "Mixed sources"}</span>
                    <InfoTip label="About these curves">
                        <span>{allMakerTests() ? "Each maker tested its own actuator. None of these tests is independent." : "Some makers tested their own actuator. The conditions below say who tested."}</span>
                        <span>Heat sinks, speeds and heat limits differ between tests, so this is not a ranking.</span>
                        <span>The lines only join the points that were published.</span>
                    </InfoTip>
                </div>
                <Switch label="Show torque as" options={["N·m", "% of peak"]} on={unit === "pct"} onChange={(on) => setUnit(on ? "pct" : "nm")} />
            </div>
            <HeatChart unit={unit} />
            <ul className="hc-key" aria-label="Chart key">
                <li><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="3.4" fill="currentColor" /></svg>reached its heat limit</li>
                <li><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>held, limit not reached</li>
                <li>Different test setups, not a ranking</li>
            </ul>
            <section className="hc-more" aria-label="Test details">
                <Fold title="Test conditions and sources"><Conditions /></Fold>
                {left ? <Fold title="Left off the chart" count={left}><LeftOut /></Fold> : null}
            </section>
            <p className="hc-foot">As of {BENCHMARKS_AS_OF} · <a href={BENCHMARKS_PATH}>All benchmarks</a></p>
        </main>
        <PublicFooter />
    </div>;
}
