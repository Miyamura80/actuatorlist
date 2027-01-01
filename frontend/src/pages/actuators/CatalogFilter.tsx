import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { tierRange } from "../../lib/columns";
import { AXES } from "./axes";
import { type CatalogState, filterCount, togglePick } from "./catalog-state";
import { type Facet, type FacetOption, FLAG_FACETS, MAIN_FACETS, MORE_FACETS } from "./facets";
import { Tier } from "../../components/ui/Tier";

interface Props {
    state: CatalogState;
    // The chart plots force, not torque.
    linear: boolean;
    // Parts in the table with the current choices.
    count: number;
    onChange: (patch: Partial<CatalogState>) => void;
}

// Below this width the panel needs the whole screen.
const PHONE = 700;
const FOOTER = 90;

// One search box and one Filter button for the chart and the table below it.
// The options wear the table's icons with their ranges, so they are its key.
export function CatalogFilter({ state, linear, count, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const bar = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const n = filterCount(state);
    const close = () => {
        setOpen(false);
        button.current?.focus();
    };
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            button.current?.focus();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);
    // Fit between the bar and the bottom of the screen; on a phone, bring the
    // bar to the top first.
    useLayoutEffect(() => {
        if (!open || !bar.current || !panel.current) return;
        const { top } = bar.current.getBoundingClientRect();
        if (window.innerWidth < PHONE && top > 0) window.scrollBy(0, top);
        const room = window.innerHeight - bar.current.getBoundingClientRect().bottom - FOOTER;
        panel.current.style.setProperty("--room", `${Math.max(240, room)}px`);
    }, [open]);

    const facet = (f: Facet) => (
        <Row key={f.key} title={f.title} layout={f.column ? "tiers" : "chips"}>
            {f.options.map((o) => (
                <Choice
                    key={o.value}
                    on={state.picks[f.key]?.includes(o.value) ?? false}
                    onClick={() => onChange({ picks: togglePick(state.picks, f.key, o.value) })}
                >
                    <OptionLabel facet={f} option={o} />
                </Choice>
            ))}
        </Row>
    );

    return (
        <div className="ac-bar" ref={bar}>
            <input
                className="ac-search"
                type="search"
                placeholder="Find a part or maker"
                aria-label="Find a part or maker"
                value={state.search}
                onChange={(e) => onChange({ search: e.target.value })}
            />
            <button
                ref={button}
                type="button"
                className="ac-choice ac-open"
                aria-label={n ? `Filter, ${n} on` : "Filter"}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((o) => !o)}
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                    <path d="M1.5 4h13M4 8h8M6.5 12h3" />
                </svg>
                Filter
                {n > 0 && <b>{n}</b>}
            </button>
            {open && (
                <>
                    {/* Catches the click that closes the panel, so it never lands on a part. */}
                    <div className="ac-backdrop" onClick={() => setOpen(false)} />
                    <div className="ac-panel" id={panelId} ref={panel} role="dialog" aria-label="Filter">
                        <div className="ac-panel-body">
                            <div className="ac-view">
                                <Row title={linear ? "Force against" : "Torque against"} layout="joined">
                                    {AXES.map((x) => (
                                        <Choice key={x.key} on={state.axis === x.key} onClick={() => onChange({ axis: x.key })}>
                                            {x.key === "speed" ? "Speed" : x.column.label}
                                        </Choice>
                                    ))}
                                </Row>
                                <Row title="Show specs as" layout="joined">
                                    <Choice on={!state.raw} onClick={() => onChange({ raw: false })}>Icons</Choice>
                                    <Choice on={state.raw} onClick={() => onChange({ raw: true })}>Numbers</Choice>
                                </Row>
                            </div>
                            {MAIN_FACETS.map(facet)}
                            <details className="ac-more">
                                <summary>More specs</summary>
                                {MORE_FACETS.map(facet)}
                                <Row title="Only show" layout="chips">
                                    <Choice on={state.lineOnly} onClick={() => onChange({ lineOnly: !state.lineOnly })}>On the line</Choice>
                                    {FLAG_FACETS.map((f) => (
                                        <Choice key={f.key} on={f.key in state.picks} onClick={() => onChange({ picks: togglePick(state.picks, f.key, "1") })}>
                                            {f.title}
                                        </Choice>
                                    ))}
                                </Row>
                            </details>
                        </div>
                        <div className="ac-panel-foot">
                            <button type="button" className="ac-choice" disabled={!n} onClick={() => onChange({ picks: {}, lineOnly: false })}>
                                Clear
                            </button>
                            <button type="button" className="ac-choice ac-go" onClick={close}>
                                <span aria-live="polite">Show {count} {count === 1 ? "part" : "parts"}</span>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

function Row({ title, layout, children }: { title: string; layout: "tiers" | "chips" | "joined"; children: ReactNode }) {
    return (
        <div className="ac-row" role="group" aria-label={title}>
            <b>{title}</b>
            <div className={`ac-${layout}`}>{children}</div>
        </div>
    );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button type="button" className="ac-choice" aria-pressed={on} onClick={onClick}>
            {children}
        </button>
    );
}

function OptionLabel({ facet, option }: { facet: Facet; option: FacetOption }) {
    const { column } = facet;
    if (column?.tiers)
        return (
            <>
                <Tier icon={column.tiers.icon} level={Number(option.value)} />
                <small>{tierRange(column, Number(option.value))}</small>
            </>
        );
    return (
        <>
            {option.hue !== undefined && <i className="ac-swatch" style={{ "--hue": option.hue } as React.CSSProperties} />}
            {option.flag && <span aria-hidden="true">{option.flag}</span>}
            {facet.key === "control" && <span className="ac-letters" aria-hidden="true"><b>{option.value}</b></span>}
            {option.label}
        </>
    );
}
