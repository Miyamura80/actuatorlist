import { Fragment, type ReactNode, useEffect, useMemo, useState } from "react";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { ActuatorLogo } from "../../components/logos/ActuatorLogo";
import { Fold } from "../../components/ui/Fold";
import { IndependenceBadge, MAX_OVERLAY, OriginBadge, type Series, ThermalChart, TnChart } from "../../components/benchmarks/charts";
import {
    BENCHMARKS_AS_OF,
    BENCHMARKS_PATH,
    BENCHMARK_RUNS,
    type BenchmarkIndependence,
    type BenchmarkRun,
    DELTA_METRICS,
    GROUP_LABEL,
    INDEPENDENCE_LABEL,
    METRICS,
    PROTOCOL_URL,
    SUBMIT_URL,
    benchmarkedIds,
    continuousTorque,
    curveFor,
    curveRuns,
    datasheetDeltas,
    formatRatio,
    groupsCovered,
    isRanked,
    measuredLeaderboard,
    rankCaveat,
    reportedMetrics,
    runKey,
    thermalRuns,
    VERDICT_TONE,
} from "../../../../src/benchmarks";
import { HEAT_PATH } from "../../../../src/benchmarks/heat";
import { ACTUATORS } from "../../lib/data";
import { readOpenRun, readPicks, writePicks } from "./url-state";
import "../tools.css";
import "../../components/benchmarks/benchmarks.css";

const TITLE = "Benchmarks";
const nameOf = (id: string) => ACTUATORS.find((a) => a.id === id)?.name ?? id;
const num = (v: number) => String(Number(v.toPrecision(3)));

// Actuators with a T-N curve, in catalog order of first appearance.
const CURVE_IDS = [...new Set(curveRuns().map((r) => r.actuatorId))];
const DEFAULT_PICKS = ["xiaomi-cybergear", "robstride-02", "robstride-00", "dynamixel-xm540-w270-t"].filter((id) => CURVE_IDS.includes(id));

function Section({ n, id, title, lede, children }: { n: string; id: string; title: string; lede: string; children: ReactNode }) {
    return <section className="bm-sec" id={id} aria-labelledby={`${id}-h`}>
        <h2 id={`${id}-h`}><span>{n}</span>{title}</h2>
        <p>{lede}</p>
        {children}
    </section>;
}

// Diverging bars: measured over datasheet, shortfall to the left. Grouped by
// who ran the test; only independent runs carry a verdict, coloured by it.
const GROUPS: { independence: BenchmarkIndependence; title: string }[] = [
    { independence: "independent", title: "Independent tests" },
    { independence: "vendor-affiliated", title: "Affiliated tests" },
    { independence: "vendor", title: "Maker-reported" },
];

// A claim the run matches to within half a percent draws no bar, so those
// rows fold into one line instead of filling the chart with empty tracks.
const isEven = (ratio: number) => Math.abs(ratio - 1) < 0.005;

function DeltaBars() {
    const all = datasheetDeltas(ACTUATORS);
    const rows = all.filter((d) => !isEven(d.ratio));
    const even = all.filter((d) => isEven(d.ratio));
    const lo = -1;
    const hi = 0.5;
    const pos = (v: number) => ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * 100;
    const zero = pos(0);
    const row = (d: (typeof all)[number]) => {
        const m = DELTA_METRICS[d.metric];
        const r = d.ratio - 1;
        const tone = d.verdict ? VERDICT_TONE[d.verdict] : "none";
        const left = Math.min(pos(r), zero);
        const width = Math.abs(pos(r) - zero);
        const claim = `${d.bound === "max" ? "max " : ""}${num(d.datasheet)} ${m.unit}`;
        return <li key={`${runKey(d.run)}-${d.metric}`} data-actuator={d.actuator.id} data-metric={d.metric} data-verdict={d.verdict ?? "none"}>
            <span className="bm-delta-name"><ActuatorLogo id={d.actuator.id} /><a href={`/actuators/${d.actuator.id}`}>{d.actuator.name}</a><small>{m.label}</small></span>
            <div className="bm-track" title={`${num(d.measured)} ${m.unit} measured vs ${claim} datasheet (${d.claimSource})`}>
                <span className={`bm-bar is-${isEven(d.ratio) ? "even" : tone}`} style={{ left: `${left}%`, width: `${width}%` }} />
            </div>
            <span className="bm-mono">{formatRatio(d.ratio)}</span>
            <span className="bm-verdict">{d.status}</span>
        </li>;
    };
    const zeroVar = { ["--zero" as string]: `${zero}%` };
    return <div className="bm-delta-groups">
        {GROUPS.map((g) => {
            const group = rows.filter((d) => d.run.independence === g.independence);
            if (group.length === 0) return null;
            return <div key={g.independence} className="bm-delta-group" data-independence={g.independence}>
                <h3>{g.title}</h3>
                <ol className="bm-delta" style={zeroVar}>{group.map(row)}</ol>
            </div>;
        })}
        {even.length ? <Fold className="bm-even" title={`${even.length} ${even.length === 1 ? "claim matches" : "claims match"} the datasheet`}>
            <ol className="bm-delta" style={zeroVar}>{even.map(row)}</ol>
        </Fold> : null}
    </div>;
}

function Leaderboard() {
    const rows = measuredLeaderboard(ACTUATORS);
    const top = rows[0]?.densityNmPerKg ?? 1;
    return <ol className="bm-leader">
        {rows.map((row) => <li key={row.actuator.id}>
            <span className="with-logo"><ActuatorLogo id={row.actuator.id} /><a href={`/actuators/${row.actuator.id}`}>{row.actuator.name}</a></span>
            <div className="bm-fill" style={{ width: `${(row.densityNmPerKg / top) * 100}%` }} title={`${num(row.continuousNm)} N·m continuous, ${row.weightG} g`} />
            <span className="bm-mono">{num(row.densityNmPerKg)} N·m/kg</span>
            <span>{row.run.independence === "independent" ? null : <IndependenceBadge run={row.run} />}</span>
        </li>)}
    </ol>;
}

function metricRows(run: BenchmarkRun): [string, string][] {
    return reportedMetrics(run)
        .filter((k) => k !== "torqueSpeed" && k !== "thermal")
        .map((k) => [METRICS[k].label, `${num(run[k] as number)} ${METRICS[k].unit} ± ${run.uncertainty[k]}`]);
}

function RunCard({ run, open }: { run: BenchmarkRun; open: boolean }) {
    const rig = run.rig;
    const cont = continuousTorque(run);
    return <li>
        <details className="bm-run" id={`run-${run.actuatorId}-${run.runId}`} open={open} data-run={runKey(run)}>
            <summary>
                <OriginBadge run={run} />
                <IndependenceBadge run={run} />
                <b className="with-logo"><ActuatorLogo id={run.actuatorId} />{nameOf(run.actuatorId)}</b>
                <span className="bm-mono">{run.runId} · {run.date} · {run.dataMethod}{rankCaveat(run) ? ` · ${rankCaveat(run)}` : ""}</span>
                <span className="bm-mono">{groupsCovered(run).map((g) => GROUP_LABEL[g]).join(", ")}</span>
            </summary>
            <div className="bm-run-body">
                {run.note ? <p>{run.note}</p> : null}
                {run.notRanked ? <p className="bm-flag">Not ranked: {run.notRanked}</p> : null}
                {run.plausibilityNote ? <p className="bm-flag">Flagged: {run.plausibilityNote}</p> : null}
                <dl>
                    <dt>Independence</dt>
                    <dd>{INDEPENDENCE_LABEL[run.independence]}: {run.independenceNote}</dd>
                    {(run.claims ?? []).map((c) => <Fragment key={c.metric}><dt>Claim</dt><dd>{METRICS[c.metric].label} {c.bound === "max" ? "at most " : ""}{num(c.value)} {METRICS[c.metric].unit}: {c.source}</dd></Fragment>)}
                    {run.methodNote ? <><dt>Method</dt><dd>{run.methodNote}</dd></> : null}
                    {run.revision ? <><dt>Revision</dt><dd>{run.revision}</dd></> : null}
                    <dt>Rig</dt>
                    <dd>{rig.torqueSensor}{rig.accuracyPct === null ? "" : ` (${rig.accuracyPct}% FS)`}; {rig.encoder}; {rig.controller}{rig.firmware ? ` ${rig.firmware}` : ""}</dd>
                    <dt>Conditions</dt>
                    <dd className="bm-mono">{rig.busV === null ? "bus not stated" : `${rig.busV} V`} · {rig.ambientC === null ? "ambient not stated" : `${rig.ambientC} °C`}</dd>
                    {run.torqueSpeed?.length ? <><dt>T-N</dt><dd className="bm-mono">{run.torqueSpeed.length} points ± {run.uncertainty.torqueSpeed} N·m</dd></> : null}
                    {run.thermal?.length ? <><dt>Thermal</dt><dd className="bm-mono">{run.thermal.map((p) => `${p.torqueNm} N·m ${p.tToLimitS === null ? "continuous" : `${p.tToLimitS} s`}`).join(" · ")} ± {run.uncertainty.thermal} N·m{cont === undefined ? "" : ` (continuous ${num(cont)} N·m)`}</dd></> : null}
                    {metricRows(run).map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd className="bm-mono">{value}</dd></Fragment>)}
                    <dt>Source</dt>
                    <dd>{run.source ? <a href={run.source.url}>{run.source.title}</a> : `@${run.submitter ?? "unknown"}`}</dd>
                </dl>
            </div>
        </details>
    </li>;
}

// /benchmarks: measured actuator performance against the datasheet. The T-N
// overlay picks live in ?tn=, an open run in #run=<actuator>/<run>.
export function Benchmarks({ menuOpen = false }: { menuOpen?: boolean }) {
    const [picks, setPicks] = useState<string[]>(() => {
        const fromUrl = readPicks(window.location.search);
        return fromUrl === null ? DEFAULT_PICKS : fromUrl.filter((id) => CURVE_IDS.includes(id)).slice(0, MAX_OVERLAY);
    });
    // The open run follows #run=…, including legend links clicked on this page.
    const [openRun, setOpenRun] = useState(() => readOpenRun(window.location.hash));
    useEffect(() => {
        const onHash = () => setOpenRun(readOpenRun(window.location.hash));
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, []);
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => { document.title = prev; };
    }, []);
    useEffect(() => {
        if (openRun) document.getElementById(`run-${openRun.replace("/", "-")}`)?.scrollIntoView?.({ block: "start" });
    }, [openRun]);
    const toggle = (id: string) => {
        const next = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(0, MAX_OVERLAY);
        setPicks(next);
        window.history.replaceState(window.history.state, "", `${BENCHMARKS_PATH}${writePicks(window.location.search, next)}${window.location.hash}`);
    };
    const tnSeries: Series[] = useMemo(() => picks.flatMap((id) => {
        const run = curveFor(id);
        return run ? [{ label: nameOf(id), run }] : [];
    }), [picks]);
    const thermal = thermalRuns().filter(isRanked);
    const thermalGroups = [thermal.slice(0, MAX_OVERLAY), thermal.slice(MAX_OVERLAY, MAX_OVERLAY * 2)].filter((g) => g.length);
    const community = BENCHMARK_RUNS.filter((r) => r.origin === "community").length;
    return <div className="tool-page bm-page">
        <PublicHeader path={BENCHMARKS_PATH} initialOpen={menuOpen} />
        <main className="tool-main">
            <header className="tool-head bm-head">
                <p className="tool-kicker">Measured · as of {BENCHMARKS_AS_OF}</p>
                <h1>{TITLE}</h1>
                <p className="tool-lede">What actuators do on a dyno, next to what the datasheet claims.</p>
                <a className="bm-cta" href={SUBMIT_URL}>Submit a run</a>
                <div className="bm-stats">
                    <div><b>{BENCHMARK_RUNS.length}</b><span>runs</span></div>
                    <div><b>{benchmarkedIds().length}</b><span>actuators</span></div>
                    <div><b>{curveRuns().length}</b><span>T-N curves</span></div>
                    <div><b>{community}</b><span>community runs</span></div>
                </div>
            </header>

            <Section n="01" id="leaderboard" title="Measured leaderboard" lede="Continuous N·m per kg of actuator. Maker data is badged.">
                <Leaderboard />
            </Section>

            <Section n="02" id="delta" title="Datasheet vs measured" lede="Measured over claimed. Only independent tests get a verdict.">
                <DeltaBars />
            </Section>

            <Section n="03" id="curves" title="Torque-speed" lede={`Overlay up to ${MAX_OVERLAY} T-N curves.`}>
                <div className="bm-picks" role="group" aria-label="Actuators on the overlay">
                    {CURVE_IDS.map((id) => <button key={id} type="button" aria-pressed={picks.includes(id)} disabled={!picks.includes(id) && picks.length >= MAX_OVERLAY} onClick={() => toggle(id)}><ActuatorLogo id={id} />{nameOf(id)}</button>)}
                </div>
                <TnChart series={tnSeries} title="Measured torque against speed" />
            </Section>

            <Section n="04" id="thermal" title="Thermal derating" lede="How long each torque holds before the winding limit.">
                {thermalGroups.map((g, i) => <ThermalChart key={g.map(runKey).join()} series={g.map((run) => ({ label: nameOf(run.actuatorId), run }))} title={`Thermal derating, group ${i + 1}`} />)}
                <p><a href={HEAT_PATH}>Read every point on the heat curves page</a></p>
            </Section>

            <Section n="05" id="runs" title="All runs" lede="Rig, method, uncertainty and source per run.">
                <ul className="bm-runs">
                    {BENCHMARK_RUNS.map((r) => <RunCard key={runKey(r)} run={r} open={openRun === runKey(r)} />)}
                </ul>
                <p><a href={PROTOCOL_URL}>Test protocol</a> · <a href="/api/v1/benchmarks">JSON</a> · <a href={`${BENCHMARKS_PATH}.md`}>Markdown</a></p>
            </Section>
        </main>
        <PublicFooter />
    </div>;
}
