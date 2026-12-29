import { PublicHeader } from "../components/PublicHeader";
import { EngineeringEvidencePanel } from "../components/EngineeringEvidencePanel";
import { MeasuredPanel } from "../components/benchmarks/MeasuredPanel";
import { evidenceFor, fieldCaveat, isReducerFamily } from "../../../src/catalog/evidence";
import { lazy, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ACTUATORS } from "../lib/data";
import { num, price } from "../lib/format";
import { Link } from "../lib/router";
import { makerOf } from "../../../src/brands";
import { CompanyLogo } from "../components/CompanyLogo";
import { CountryFlag } from "../components/CountryFlag";
import { SdkBadge } from "./sdk/SdkBadge";
import { PriceSparkline } from "../components/prices/PriceSparkline";
import { posterUrl } from "../three/kit-ui";
import { SceneFrame } from "../three/SceneFrame";
import { RelatedPanel } from "../components/related/RelatedPanel";

const SiteScene = lazy(() => import("../three/SiteScenes"));

interface Props {
    id: string;
    menuOpen?: boolean;
}

type Kind = "outline" | "interface" | "boundary";

interface PartDef {
    kind: Kind;
    label: string;
    blurb: string;
}

// The abstract stack deliberately does not depict unverified internal geometry.
const PARTS: PartDef[] = [
    { kind: "outline", label: "Product envelope", blurb: "Illustrative silhouette; dimensions and mounting geometry are not to scale." },
    { kind: "interface", label: "Mechanical interface", blurb: "Confirm the selected model drawing, reduction and load support before design use." },
    { kind: "boundary", label: "System boundary", blurb: "Motor, sensing and drive integration require model-specific confirmation." },
];

export function ExplodedView({ id, menuOpen = false }: Props) {
    const actuator = ACTUATORS.find((a) => a.id === id);
    const stageRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    if (!actuator) {
        return (
            <div className="exploded-page">
                <PublicHeader path="/actuators" initialOpen={menuOpen} />
                <div className="xp-missing">
                    <p>No actuator with id "{id}".</p>
                    <Link to="/actuators" className="page-nav-link">
                        Back to the gallery
                    </Link>
                    <Link to="/index" className="page-nav-link">
                        Browse all pages
                    </Link>
                </div>
            </div>
        );
    }

    const reducerFamily = isReducerFamily(id);
    const parts = PARTS.map((part) => part.kind === "boundary" ? {
        ...part,
        blurb: reducerFamily
            ? "Reducer only; select motor and drive separately. Sensor electronics are not a motor driver."
            : actuator.category === "frameless_driver"
                ? "Frameless motor / drive offering; enclosure, load support and integration depend on configuration."
                : "Motor, sensing and drive integration require model-specific confirmation.",
    } : part);

    return (
        <div className="exploded-page">
            <PublicHeader path="/actuators" initialOpen={menuOpen} />

            <div className="xp-scroll" ref={scrollRef}>
                <div className="xp-stage" ref={stageRef}>
                    <div className="xp-heading">
                        <p className="xp-eyebrow with-logo">
                            <CompanyLogo name={makerOf(actuator.brand)} size={20} />
                            <CountryFlag country={actuator.country} />
                            {actuator.brand}
                        </p>
                        <h1>{actuator.name}</h1>
                        <p className="xp-evidence">{evidenceFor(actuator).label}</p>
                        <SdkBadge actuatorId={actuator.id} />
                        <p className="xp-hint">{"Conceptual silhouette: not CAD or model-specific internals."} {reducerFamily ? "Generic reducer illustration. No motor included." : "Scroll to separate the illustrative parts."}</p>
                        <a className="xp-specs-jump" href="#catalog-content">
                            Jump to specifications
                        </a>
                    </div>

                    <div className="xp-viewport">
                        <ConceptScene scrollRef={scrollRef} stageRef={stageRef} />
                    </div>

                    <ol className="xp-callouts">
                        {parts.map((part, i) => (
                            <li
                                key={part.kind}
                                className="xp-callout"
                                style={{ ["--s" as string]: (i / parts.length).toFixed(3) }}
                            >
                                <span className="xp-callout-idx">
                                    {String(i + 1).padStart(2, "0")}
                                </span>
                                <div>
                                    <b>{part.label}</b>
                                    <span>{part.blurb}</span>
                                </div>
                            </li>
                        ))}
                    </ol>

                    <div className="xp-specs">
                        <Spec label="Peak torque" value={`${num(actuator.peak_torque_nm)} N·m`} caveat={fieldCaveat(actuator, "peak_torque_nm")} />
                        <Spec label="Rated torque" value={`${num(actuator.rated_torque_nm)} N·m`} caveat={fieldCaveat(actuator, "rated_torque_nm")} />
                        <Spec
                            label="Torque density"
                            value={`${num(actuator.torque_density_nm_per_kg)} N·m/kg`}
                            caveat={fieldCaveat(actuator, "torque_density_nm_per_kg")}
                        />
                        <Spec label="Reduction" value={actuator.gear_ratio ?? "–"} caveat={fieldCaveat(actuator, "gear_ratio")} />
                        <Spec label="Weight" value={`${num(actuator.weight_g)} g`} caveat={fieldCaveat(actuator, "weight_g")} />
                        <Spec label="Price" value={price(actuator.price_usd)} caveat={fieldCaveat(actuator, "price_usd")}>
                            <PriceSparkline id={actuator.id} />
                        </Spec>
                    </div>
                </div>
            </div>
            <EngineeringEvidencePanel id={id} />
            <MeasuredPanel id={id} />
            <RelatedPanel actuator={actuator} />
        </div>
    );
}

function Spec({ label, value, caveat, children }: { label: string; value: string; caveat?: string; children?: ReactNode }) {
    return (
        <div className="xp-spec">
            <span className="xp-spec-label">{label}</span>
            <span className="xp-spec-value">{value}</span>
            {caveat && <small>{caveat}</small>}
            {children}
        </div>
    );
}

// A generic stack, so the scroll has something to separate without fake CAD.
// It follows the scroll itself: only the scene redraws, not the page.
function ConceptScene({ scrollRef, stageRef }: { scrollRef: RefObject<HTMLElement | null>; stageRef: RefObject<HTMLElement | null> }) {
    const [explode, setExplode] = useState(0);
    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const scroll = scrollRef.current;
            if (!scroll) return;
            const rect = scroll.getBoundingClientRect();
            const total = rect.height - window.innerHeight;
            const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
            // The callouts and specs fade with the scroll in CSS.
            stageRef.current?.style.setProperty("--p", p.toFixed(4));
            // Fully apart by the time the specs fade in.
            setExplode(Math.min(1, Math.round((p / 0.72) * 100) / 100));
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, [scrollRef, stageRef]);
    return (
        <SceneFrame title="Generic actuator stack that comes apart as you scroll" poster={posterUrl("product-concept")} wake="auto" eager className="xp-scene">
            {(state) => <SiteScene {...state} id="product-concept" explode={explode} />}
        </SceneFrame>
    );
}
