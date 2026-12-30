import { PRICES_PATH } from "../../../../src/paths";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { CategorySlug } from "../../../../src/catalog";
import { PRICES_AS_OF, TYPE_NAME, type TypeRow, dollars, priceBoard, typeFinding, verdictText } from "../../../../src/prices";
import { PublicFooter } from "../../components/PublicFooter";
import { PublicHeader } from "../../components/PublicHeader";
import { isPlainClick } from "../../lib/click";
import { CompareView } from "./CompareView";
import { HistoryPanel } from "./HistoryPanel";
import { MetalsView } from "./MetalsView";
import { ModelsView, typeRowOf } from "./ModelsView";
import { TypesView } from "./TypesView";
import { pricesHref, stepIn, stepOut, usePricesLocation } from "./location";
import { ChangeTip, swatch } from "./parts";
import "../tools.css";
import "../trends/trends.css";
import "./prices.css";

// A row whose content is built only once it is opened. An old link to its
// chart opens it and brings it into view.
function LazyFold({ title, linked, children }: { title: string; linked: boolean; children: ReactNode }) {
    const [open, setOpen] = useState(linked);
    const ref = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        if (!linked) return;
        setOpen(true);
        ref.current?.scrollIntoView?.({ block: "start" });
    }, [linked]);
    return (
        <details ref={ref} className="fold" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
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

function AllTypesHead() {
    const v = verdictText(priceBoard().verdict);
    return (
        <header className="pr-head">
            <h1>Are robot actuators getting cheaper?</h1>
            <div className="pr-answer">
                <p>
                    <b>{v.lead}</b> {v.rest}{" "}
                    <ChangeTip>
                        <span>The typical price is the middle one of each type. Its line averages the moves of the actuators we can compare.</span>
                    </ChangeTip>
                </p>
            </div>
        </header>
    );
}

function TypeHead({ type }: { type: TypeRow }) {
    const f = typeFinding(type);
    const back = pricesHref(null);
    return (
        <header className="pr-head" style={swatch(type.category)}>
            <a
                className="pr-back"
                href={back}
                onClick={(e) => {
                    if (!isPlainClick(e)) return;
                    e.preventDefault();
                    stepOut(back);
                }}
            >
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M8 2L4 6l4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                All types
            </a>
            <h1 className="pr-type" tabIndex={-1}>
                {TYPE_NAME[type.category]}
            </h1>
            <div className="pr-answer">
                <p>
                    <b>{f.lead}</b> {f.rest} Typical price now: {dollars(type.median)}.
                </p>
            </div>
        </header>
    );
}

// Focus follows the view: into a type's heading when its list opens, and back
// to the row or model that was left, whether by link, Escape or the Back button.
function useFocusFollows(type: CategorySlug | null, actuator: string | null) {
    const main = useRef<HTMLElement>(null);
    const last = useRef({ type, actuator });
    useEffect(() => {
        const from = last.current;
        last.current = { type, actuator };
        const focus = (selector: string) => main.current?.querySelector<HTMLElement>(selector)?.focus();
        if (from.actuator && !actuator) focus(`[data-model="${CSS.escape(from.actuator)}"]`);
        else if (type && from.type !== type) focus("h1");
        else if (from.type && !type) focus(`[data-type="${from.type}"]`);
    }, [type, actuator]);
    return main;
}

export function Prices({ menuOpen = false }: { menuOpen?: boolean }) {
    const at = usePricesLocation();
    const type = at.type ? typeRowOf(at.type) : undefined;
    const category = type?.category ?? null;
    const main = useFocusFollows(category, at.actuator);
    const title = type ? `${TYPE_NAME[type.category]}: actuator prices` : "Actuator prices";
    useEffect(() => {
        const prev = document.title;
        document.title = title;
        return () => {
            document.title = prev;
        };
    }, [title]);
    return (
        <div className="tool-page tr-page pr-page">
            <PublicHeader path={PRICES_PATH} initialOpen={menuOpen} />
            <main className="tool-main" ref={main}>
                {type ? (
                    <>
                        <TypeHead type={type} />
                        <ModelsView key={type.category} type={type} onOpen={(id) => stepIn(pricesHref(type.category, id), true)} />
                    </>
                ) : (
                    <>
                        <AllTypesHead />
                        <TypesView onPick={(c) => stepIn(pricesHref(c))} />
                        <section className="pr-more" aria-label="More price charts">
                            <LazyFold title="Prices by country and brand" linked={at.fold === "compare"}>
                                <CompareView />
                            </LazyFold>
                            <LazyFold title="Actuator prices and magnet metal prices" linked={at.fold === "metals"}>
                                <MetalsView />
                            </LazyFold>
                        </section>
                    </>
                )}
                <p className="pr-asof">List prices in US dollars, {PRICES_AS_OF}</p>
            </main>
            <PublicFooter />
            {at.actuator && <HistoryPanel key={at.actuator} id={at.actuator} onClose={() => stepOut(pricesHref(category))} />}
        </div>
    );
}
