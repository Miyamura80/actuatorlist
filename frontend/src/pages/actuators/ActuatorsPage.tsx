import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandGlyph } from "../../components/BrandGlyph";
import { CompareTray } from "../../components/CompareTray";
import { DetailPanel } from "../../components/DetailPanel";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { useCompareSelection } from "../../lib/compare-selection";
import { ACTUATORS } from "../../lib/data";
import { matchesSearch, sortNullsLast } from "../../lib/filter";
import { useLocationKey } from "../../lib/router";
import type { Actuator } from "../../types";
import { type Axis, axisOf, bestLine, onlyLinear, plottable, rise } from "./axes";
import { CatalogFilter } from "./CatalogFilter";
import { type CatalogState, DEFAULT_STATE, matchesPicks, sortValue, stateFromQuery, urlFor } from "./catalog-state";
import { LineChart } from "./LineChart";
import { RobotShortlists } from "./RobotShortlists";
import { hasColumn, SpecTable } from "./SpecTable";
import "./actuators.css";

function heading(n: number, left: number): string {
    if (left === 0) return "Nothing matches";
    if (n === 0) return left === 1 ? "1 part, not ranked" : `${left} parts, not ranked`;
    return n === 1 ? "The one actuator nothing beats" : `The ${n} actuators nothing beats`;
}

// Shortlists by robot type, then the catalog as one chart and one table under
// one filter: the parts nothing else beats, then the specs of every part. All of it lives in the URL, so a
// view is shareable.
//
// The prerendered document is always the default state, so a hydrating mount
// starts from defaults and applies the URL after hydration.
export function ActuatorsPage({ menuOpen = false, prerendered = false }: { menuOpen?: boolean; prerendered?: boolean }) {
    const [state, setState] = useState<CatalogState>(() =>
        prerendered || typeof window === "undefined" ? DEFAULT_STATE : stateFromQuery(window.location.search),
    );
    // The newest state for handlers, which stay stable so rows can skip renders.
    const latest = useRef(state);
    const show = useCallback((next: CatalogState) => {
        latest.current = next;
        setState(next);
    }, []);
    const selection = useCompareSelection();
    const locKey = useLocationKey();

    // Resync on external navigation (back/forward, or a command-palette jump
    // while already here). User-action writers do not emit navigation events.
    // biome-ignore lint/correctness/useExhaustiveDependencies: locKey is the trigger; we intentionally read live location.
    useEffect(() => {
        const next = stateFromQuery(window.location.search);
        // Usually the state already on screen: do not render the page twice.
        if (urlFor(next, window.location) !== urlFor(latest.current, window.location)) show(next);
    }, [locKey, show]);

    const update = useCallback((patch: Partial<CatalogState>) => {
        const next = { ...latest.current, ...patch };
        window.history.replaceState(window.history.state, "", urlFor(next, window.location));
        show(next);
    }, [show]);
    const onOpen = useCallback((a: Actuator) => update({ selected: a }), [update]);

    const { search, picks, lineOnly } = state;
    // Filters move the line; a search only shortens the table and fades the chart.
    const shown = useMemo(() => ACTUATORS.filter((a) => matchesPicks(a, picks)), [picks]);
    const linear = onlyLinear(shown, picks);
    const axis = axisOf(state.axis, linear);
    // A sort on a column this table does not have waits until the column is back.
    const sort = state.sort && hasColumn(state.sort.key, linear) ? state.sort : null;
    const line = useMemo(() => bestLine(shown, axis), [shown, axis]);
    const rows = useMemo(() => {
        const list = (lineOnly ? line : shown).filter((a) => matchesSearch(a, search));
        if (sort) return sortNullsLast(list, sortValue(sort.key), sort.dir);
        // The line from left to right, then the rest of the chart by torque,
        // then the parts missing one of the two figures.
        const rank = new Map(line.map((a, i) => [a, i]));
        const charted = new Set(plottable(shown, axis));
        const group = (a: Actuator) => (rank.has(a) ? 0 : charted.has(a) ? 1 : 2);
        return [...list].sort((a, b) => group(a) - group(b) || (rank.get(a) ?? 0) - (rank.get(b) ?? 0) || rise(axis, b) - rise(axis, a));
    }, [shown, line, axis, lineOnly, search, sort]);

    return (
        <div className="gallery-page">
            <PublicHeader path="/actuators" initialOpen={menuOpen} />
            <section className="gallery-hero">
                <h1>
                    <BrandGlyph className="block-tag" />
                    Robot actuators
                </h1>
            </section>
            <RobotShortlists onOpen={onOpen} />
            <h2 className="ac-heading">{heading(line.length, shown.length)}</h2>
            <CatalogFilter state={state} linear={linear} count={rows.length} onChange={update} />
            <Results state={state} sort={sort} linear={linear} axis={axis} shown={shown} line={line} rows={rows} update={update} onOpen={onOpen} picked={selection.ids} pickReady={selection.ready} onPick={selection.toggle} />
            <CompareTray rows={selection.rows} remove={selection.toggle} clear={() => selection.update([])} />
            <noscript>
                <style>{".ac-plot, .ac-bar { display: none; }"}</style>
                Picking requires JavaScript. Open product links for specifications, or use a shared /compare?compare=id,id URL.
            </noscript>
            <PublicFooter />
            <DetailPanel actuator={state.selected} onClose={() => update({ selected: null })} raw={state.raw} onRaw={(raw) => update({ raw })} />
        </div>
    );
}

interface ResultsProps {
    state: CatalogState;
    sort: CatalogState["sort"];
    linear: boolean;
    axis: Axis;
    shown: Actuator[];
    line: Actuator[];
    rows: Actuator[];
    update: (patch: Partial<CatalogState>) => void;
    onOpen: (a: Actuator) => void;
    picked: string[];
    pickReady: boolean;
    onPick: (id: string) => void;
}

// Holds the part being pointed at, so moving the mouse never re-renders the page.
// Memoised: a new render from the page would make the waiting table hydrate at once.
const Results = memo(function Results({ state, sort, linear, axis, shown, line, rows, update, onOpen, picked, pickReady, onPick }: ResultsProps) {
    const [hot, setHot] = useState<string | null>(null);
    const listed = useMemo(() => new Set(rows), [rows]);
    // Driver boards have no torque, so there is nothing to draw.
    const drawn = useMemo(() => plottable(shown, axis).length > 0, [shown, axis]);
    const plotted = useMemo(() => (drawn ? [axis.up.key, axis.column.key] : []), [drawn, axis]);
    return (
        <>
            {drawn && <LineChart axis={axis} shown={shown} line={line} listed={listed} faded={(a) => !matchesSearch(a, state.search)} hot={hot} onHot={setHot} onOpen={onOpen} />}
            {/* Its own boundary, so a hundred rows hydrate in small steps
                between taps instead of in one block. */}
            <Suspense>
                <SpecTable
                    rows={rows}
                    linear={linear}
                    line={line}
                    plotted={plotted}
                    raw={state.raw}
                    sort={sort}
                    onSort={(sort) => update({ sort })}
                    hot={hot}
                    onHot={setHot}
                    onOpen={onOpen}
                    picked={picked}
                    pickReady={pickReady}
                    onPick={onPick}
                />
            </Suspense>
        </>
    );
});
