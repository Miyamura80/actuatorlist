import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { type CategorySlug, getActuator } from "../../../../../src/catalog";
import { PRICES_AS_OF, PRICES_PATH, type PricePoint, historyFor, isPriced, latestPoint, seriesNote, yearFraction } from "../../../../../src/prices";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { ActuatorLogo } from "../../../components/logos/ActuatorLogo";
import { InfoTip } from "../../../components/ui/InfoTip";
import { StepChart, sourceLink } from "../ActuatorView";
import { CompareView } from "../CompareView";
import { MetalsView } from "../MetalsView";
import { type Change, type Row, changeSinceFirst, shopOf, whyNoChange } from "./calc";
import { TYPE, monthYear, percent, usd } from "./format";

export type Open = (id: string) => void;

export const swatch = (category: CategorySlug) => ({ "--type": TYPE[category].color }) as CSSProperties;

// Which actuator's history is open; mirrored in ?actuator=<id>.
export function useOpenActuator(): [string | null, (id: string | null) => void] {
    const [id, setId] = useState<string | null>(() => {
        const q = new URLSearchParams(window.location.search).get("actuator");
        return q && getActuator(q) ? q : null;
    });
    const update = (next: string | null) => {
        setId(next);
        const q = new URLSearchParams(window.location.search);
        if (next) q.set("actuator", next);
        else q.delete("actuator");
        window.history.replaceState(window.history.state, "", `${PRICES_PATH}?${q}`);
    };
    return [id, update];
}

// "▲ 35%", "▼ 12%" or "Same". Cheaper is cyan; the arrow and the hidden words carry it too.
export function Delta({ change }: { change: number }) {
    if (change === 0) return <span className="pv-delta is-same">Same</span>;
    const up = change > 0;
    return (
        <span className={`pv-delta ${up ? "is-up" : "is-down"}`}>
            <i aria-hidden="true">{up ? "▲" : "▼"}</i>
            <span className="pv-sr">{up ? "up " : "down "}</span>
            {percent(change)}
        </span>
    );
}

export function changeWords(c: Change): string {
    const since = monthYear(c.from.date);
    if (c.change === 0) return `Same price since ${since}.`;
    return `${c.change > 0 ? "Up" : "Down"} ${percent(c.change)} since ${since}, when it was ${usd(c.from.priceUsd)}.`;
}

// An actuator as a small button: logo, name, price. Opens its history.
export function Chip({ row, onOpen, children, dim }: { row: Row; onOpen: Open; children?: ReactNode; dim?: boolean }) {
    return (
        <button type="button" className={`pv-chip${dim ? " is-dim" : ""}`} style={swatch(row.category)} onClick={() => onOpen(row.id)} title={`${row.name}: ${usd(row.now.priceUsd)}`}>
            <ActuatorLogo id={row.id} size={18} />
            <span className="pv-chip-name">{row.name}</span>
            <b>{usd(row.now.priceUsd)}</b>
            {children}
        </button>
    );
}

// The method behind every change figure, once per page.
export function ChangeTip({ children }: { children?: ReactNode }) {
    return (
        <InfoTip label="How price changes are counted">
            <span>We compare a price only with an older price of the same product, on the same shop page, at least a year apart, and each seen on two or more days.</span>
            <span>A new shop, version, warehouse or a one-week sale does not count as a change.</span>
            {children}
        </InfoTip>
    );
}

export function TorqueTip() {
    return (
        <InfoTip label="What torque means">
            <span>Torque is turning force, in newton metres (N·m). 1 N·m holds about 100 g at the end of a 1 m arm.</span>
            <span>Price per unit of torque is the price divided by the peak torque, so big and small actuators can be compared.</span>
        </InfoTip>
    );
}

function Sources({ points }: { points: readonly PricePoint[] }) {
    return (
        <table className="pv-sources">
            <caption>Every dated price</caption>
            <thead>
                <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Price</th>
                    <th scope="col">Source</th>
                </tr>
            </thead>
            <tbody>
                {[...points].reverse().map((p) => (
                    <tr key={`${p.date}${p.method}`}>
                        <th scope="row">{p.date}</th>
                        <td>
                            {usd(p.priceUsd)}
                            {p.outOfStock && <small> out of stock</small>}
                        </td>
                        <td>
                            {p.sources.map((s) => {
                                const link = sourceLink(s);
                                const archived = link.url.includes("web.archive.org");
                                return (
                                    <a key={s} href={link.url} title={link.title}>
                                        {s.startsWith("catalog:") ? "our catalog" : shopOf(link.url)}
                                        {archived && " (archived)"}
                                    </a>
                                );
                            })}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

// One actuator's full history, in a panel at the side. A native modal dialog:
// Escape closes it, focus stays inside and returns to the opener.
function HistoryPanel({ id, onClose }: { id: string; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (el && !el.open) el.showModal();
    }, []);
    const a = getActuator(id);
    if (!a) return null;
    const points = historyFor(id);
    const last = latestPoint(id) ?? points.at(-1);
    const change = changeSinceFirst(points);
    const note = seriesNote(id);
    return (
        <dialog
            ref={ref}
            className="pv-panel"
            aria-label={`${a.name} price history`}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && ref.current?.close()}
        >
            <div className="pv-panel-body">
                <header>
                    <ActuatorLogo id={id} size={32} />
                    <div>
                        <h2>{a.name}</h2>
                        <p className="pv-type" style={swatch(a.category)}>
                            {TYPE[a.category].name}
                        </p>
                    </div>
                    <button type="button" className="drawer-close" aria-label="Close" onClick={() => ref.current?.close()}>
                        {"×"}
                    </button>
                </header>
                {last ? (
                    <>
                        <p className="pv-panel-price">
                            <b>{usd(last.priceUsd)}</b> {points.some(isPriced) ? "" : "out of stock, "}
                            {monthYear(last.date)}
                        </p>
                        <p className="pv-panel-change">{change ? changeWords(change) : whyNoChange(id)}</p>
                        {points.length > 1 && <StepChart points={points} />}
                        {note && <p className="pv-note">{note}</p>}
                        <Sources points={points} />
                    </>
                ) : (
                    <p className="pv-panel-change">No dated price for this actuator yet.</p>
                )}
                <a className="pv-specs" href={`/actuators/${encodeURIComponent(id)}`}>
                    All specs
                </a>
            </div>
        </dialog>
    );
}

// A closed row whose content is built only once it is opened.
function LazyFold({ title, children }: { title: string; children: ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
        <details className="fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
            <summary className="fold-summary">
                <svg className="fold-chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                <span className="fold-title">{title}</span>
            </summary>
            {open && <div className="fold-body">{children}</div>}
        </details>
    );
}

const DESIGNS = ["Answer", "Board", "Movers", "Budget"];

// Header, question, answer, the design itself, then the secondary charts folded away.
export function Shell({
    design,
    menuOpen,
    title,
    answer,
    openId,
    onClose,
    children,
}: {
    design: number;
    menuOpen: boolean;
    title: string;
    answer: ReactNode;
    openId: string | null;
    onClose: () => void;
    children: ReactNode;
}) {
    useEffect(() => {
        const prev = document.title;
        document.title = "Actuator prices";
        return () => {
            document.title = prev;
        };
    }, []);
    return (
        <div className="tool-page tr-page pr-page pv-page">
            <PublicHeader path={PRICES_PATH} initialOpen={menuOpen} />
            <main className="tool-main">
                <nav className="pv-switch" aria-label="Prototype designs">
                    {DESIGNS.map((name, i) => (
                        <a key={name} href={`${PRICES_PATH}?design=${i + 1}`} aria-current={design === i + 1 ? "page" : undefined}>
                            {i + 1} {name}
                        </a>
                    ))}
                    <a href={PRICES_PATH}>Current page</a>
                </nav>
                <header className="pv-head">
                    <h1>{title}</h1>
                    <div className="pv-answer">{answer}</div>
                </header>
                {children}
                <section className="pv-more" aria-label="More price charts">
                    <LazyFold title="Prices by country and brand">
                        <p className="pv-note">$/N·m is the price per unit of torque, the turning force.</p>
                        <CompareView />
                    </LazyFold>
                    <LazyFold title="Actuator prices and magnet metal prices">
                        <p className="pv-note">NdPr is the rare-earth metal in the strong magnets inside most motors.</p>
                        <MetalsView />
                    </LazyFold>
                </section>
                <p className="pv-asof">List prices in US dollars, {PRICES_AS_OF}</p>
            </main>
            <PublicFooter />
            {openId && <HistoryPanel key={openId} id={openId} onClose={onClose} />}
        </div>
    );
}

// Comparable prices as a small step line on the calendar from `from` to `to`.
export function Spark({ line, from, to, width = 120, height = 28 }: { line: readonly PricePoint[]; from: number; to: number; width?: number; height?: number }) {
    if (line.length < 2) return <span className="pv-spark-none" aria-hidden="true" />;
    const vs = line.map((p) => p.originalPrice);
    const lo = Math.min(...vs);
    const hi = Math.max(...vs);
    const x = (p: PricePoint) => 3 + ((yearFraction(p.date) - from) / (to - from)) * (width - 6);
    const y = (p: PricePoint) => (hi === lo ? height / 2 : height - 4 - ((p.originalPrice - lo) / (hi - lo)) * (height - 8));
    const d = line.map((p, i) => (i === 0 ? `M${x(p)},${y(p)}` : `H${x(p)}V${y(p)}`)).join("");
    const last = line.at(-1) as PricePoint;
    return (
        <svg className="pv-spark" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
            <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" />
            <circle cx={x(last)} cy={y(last)} r="2.5" fill="currentColor" />
        </svg>
    );
}
