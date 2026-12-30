import { useEffect, useRef } from "react";
import { getActuator } from "../../../../src/catalog";
import {
    METHOD_LABEL,
    type PricePoint,
    TYPE_NAME,
    changeOver,
    changeSinceFirst,
    changeWords,
    dollars,
    historyFor,
    isPriced,
    latestPoint,
    monthYear,
    percent,
    seriesNote,
    shopOf,
    whyNoChange,
    yearFraction,
} from "../../../../src/prices";
import { sourceOf } from "../../../../src/trends";
import { ActuatorLogo } from "../../components/logos/ActuatorLogo";
import { Axes, frame, useWidth } from "./chart";
import { swatch } from "./parts";

const H = 260;

function sourceLink(id: string): { title: string; url: string } {
    if (id.startsWith("url:")) return { title: "Product page", url: id.slice(4) };
    const { title, url } = sourceOf(id);
    return { title, url };
}

// Step chart: a listed price holds until the next one. Out-of-stock listings
// and prices for another option are hollow and do not move the line.
function StepChart({ points }: { points: readonly PricePoint[] }) {
    const [ref, width] = useWidth();
    const priced = points.filter(isPriced);
    const xs = points.map((p) => yearFraction(p.date));
    const vs = points.map((p) => p.priceUsd);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const f = frame({
        width,
        height: H,
        x0: Math.floor(x0) - (x1 - x0 < 1 ? 0.5 : 0.2),
        x1: x1 + (x1 - x0 < 1 ? 0.5 : 0.3),
        y0: Math.min(...vs) * 0.9,
        y1: Math.max(...vs) * 1.08,
        log: false,
        yLabel: (v) => `$${v >= 1000 ? `${v / 1000}k` : v}`,
    });
    const path = priced
        .map((p, i) => {
            const px = f.x(yearFraction(p.date));
            const py = f.y.at(p.priceUsd);
            return i === 0 ? `M${px},${py}` : `H${px}V${py}`;
        })
        .join("");
    return (
        <div ref={ref} className="pr-chart">
            <svg width={f.w} height={f.h} className="pr-svg" role="img" aria-label="Listed price over time">
                <Axes f={f} yLabel={(v) => `$${v >= 1000 ? `${v / 1000}k` : v}`} />
                {priced.length > 1 && <path d={path} fill="none" stroke="var(--cyan-dim)" strokeWidth={1.6} />}
                {points.map((p) => (
                    <circle
                        key={p.date + p.method}
                        cx={f.x(yearFraction(p.date))}
                        cy={f.y.at(p.priceUsd)}
                        r={3.5}
                        className={!isPriced(p) ? "tr-dot is-est pr-step-dot" : "tr-dot pr-step-dot"}
                    >
                        <title>{`${p.date}: ${dollars(p.priceUsd)}${p.outOfStock ? " (out of stock)" : ""}${p.otherOption ? " (other option)" : ""}, ${METHOD_LABEL[p.method]}`}</title>
                    </circle>
                ))}
            </svg>
        </div>
    );
}

function Sources({ points }: { points: readonly PricePoint[] }) {
    return (
        <table className="pr-sources">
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
                            {dollars(p.priceUsd)}
                            {p.outOfStock && <small> out of stock</small>}
                            {p.otherOption && <small title={p.note}> other option</small>}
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
export function HistoryPanel({ id, onClose }: { id: string; onClose: () => void }) {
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
    const year = changeOver(points, 1);
    const facts = [
        year && `Past year: ${year.change === 0 ? "same" : `${year.change > 0 ? "up" : "down"} ${percent(year.change)}`}.`,
        last?.usdPerNm != null && `Per unit of torque: ${dollars(last.usdPerNm)}.`,
    ].filter(Boolean);
    const note = seriesNote(id);
    return (
        <dialog
            ref={ref}
            className="pr-panel"
            aria-label={`${a.name} price history`}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && ref.current?.close()}
        >
            <div className="pr-panel-body">
                <header>
                    <ActuatorLogo id={id} size={32} />
                    <div>
                        <h2>{a.name}</h2>
                        <p className="pr-type" style={swatch(a.category)}>
                            {TYPE_NAME[a.category]}
                        </p>
                    </div>
                    <button type="button" className="drawer-close" aria-label="Close" onClick={() => ref.current?.close()}>
                        {"×"}
                    </button>
                </header>
                {last ? (
                    <>
                        <p className="pr-panel-price">
                            <b>{dollars(last.priceUsd)}</b> {points.some(isPriced) ? "" : "out of stock, "}
                            {monthYear(last.date)}
                        </p>
                        <p className="pr-panel-change">{change ? changeWords(change) : whyNoChange(id)}</p>
                        {facts.length > 0 && <p className="pr-panel-facts">{facts.join(" ")}</p>}
                        {points.length > 1 && <StepChart points={points} />}
                        {note && <p className="pr-note">{note}</p>}
                        <Sources points={points} />
                    </>
                ) : (
                    <p className="pr-panel-change">No dated price for this actuator yet.</p>
                )}
                <a className="pr-specs" href={`/actuators/${encodeURIComponent(id)}`}>
                    All specs
                </a>
            </div>
        </dialog>
    );
}
