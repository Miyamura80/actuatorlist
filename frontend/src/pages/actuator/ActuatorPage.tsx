import { lazy, useState } from "react";
import { makerOf } from "../../../../src/brands";
import { evidenceFor } from "../../../../src/catalog/evidence";
import { engineeringEvidenceFor } from "../../../../src/catalog/engineering-evidence";
import { ActuatorThumb } from "../../components/ActuatorThumb";
import { MeasuredPanel } from "../../components/benchmarks/MeasuredPanel";
import { CompanyLogo } from "../../components/CompanyLogo";
import { CountryFlag } from "../../components/CountryFlag";
import { EngineeringEvidencePanel } from "../../components/EngineeringEvidencePanel";
import { PublicHeader } from "../../components/PublicHeader";
import { RelatedPanel } from "../../components/related/RelatedPanel";
import { SpecSwitch } from "../../components/ui/Switch";
import { isLinear } from "../../lib/columns";
import { ACTUATORS } from "../../lib/data";
import { Link } from "../../lib/router";
import { posterUrl } from "../../three/kit-ui";
import { SceneFrame } from "../../three/SceneFrame";
import { type Actuator, CATEGORY_MAP } from "../../types";
import { SdkBadge } from "../sdk/SdkBadge";
import { Facts } from "./Facts";
import type { AxisKey } from "./profile";
import { Radar } from "./Radar";
import { Similar } from "./Similar";
import { hasTiles, SpecTiles } from "./SpecTiles";
import "../../components/ui/spec-table.css";
import "./actuator-page.css";

const SiteScene = lazy(() => import("../../three/SiteScenes"));

export function ActuatorPage({ id, menuOpen = false }: { id: string; menuOpen?: boolean }) {
    const actuator = ACTUATORS.find((a) => a.id === id);
    return (
        <div className="part-page">
            <PublicHeader path="/actuators" initialOpen={menuOpen} />
            {actuator ? <Part key={id} a={actuator} /> : (
                <div className="part-missing">
                    <p>No actuator with id "{id}".</p>
                    <Link to="/actuators" className="page-nav-link">Back to the gallery</Link>
                    <Link to="/index" className="page-nav-link">Browse all pages</Link>
                </div>
            )}
        </div>
    );
}

function Part({ a }: { a: Actuator }) {
    const [raw, setRaw] = useState(false);
    // The figure pointed at, lit on the radar and in its tile together.
    const [active, setActive] = useState<AxisKey | null>(null);
    const type = CATEGORY_MAP[a.category];
    const evidence = evidenceFor(a).label;
    return (
        <main className="part-main">
            <div className="part-top">
                <div className="part-photo">
                    {a.image_url ? <span className="ac-tile"><ActuatorThumb actuator={a} /></span> : <Stand actuator={a} />}
                </div>
                <div className="part-heading">
                    <p className="part-maker with-logo">
                        <CompanyLogo name={makerOf(a.brand)} size={24} />
                        {a.brand}
                        <CountryFlag country={a.country} />
                    </p>
                    <h1>{a.name}</h1>
                    <p className="part-tags">
                        <span><i className="ac-swatch" style={{ "--hue": type.hue } as React.CSSProperties} />{type.label}</span>
                        <span className="part-evidence" data-checked={evidence.startsWith("Catalog headline specs spot-checked") || undefined}>{evidence}</span>
                        <SdkBadge actuatorId={a.id} />
                    </p>
                    <Facts actuator={a} />
                    <p className="part-links">
                        {a.product_url && (
                            <a className="cta-primary" href={a.product_url} data-measure-event="manufacturer_click" data-product-id={a.id} data-measure-surface="product" target="_blank" rel="noopener noreferrer">
                                Product page
                            </a>
                        )}
                        {a.datasheet_url && (
                            <a href={a.datasheet_url} data-measure-event="datasheet_click" data-product-id={a.id} data-measure-surface="product" target="_blank" rel="noopener noreferrer">
                                Datasheet
                            </a>
                        )}
                        <a href="#catalog-content">All specs</a>
                    </p>
                </div>
                <Radar actuator={a} active={active} onActive={setActive} />
            </div>
            {hasTiles(a) && <SpecSwitch raw={raw} onRaw={setRaw} />}
            <SpecTiles actuator={a} raw={raw} active={active} onActive={setActive} />
            <MeasuredPanel id={a.id} />
            <Similar actuator={a} />
            {engineeringEvidenceFor(a.id) && <EngineeringEvidencePanel id={a.id} compact />}
            <RelatedPanel actuator={a} />
        </main>
    );
}

// Three plain solids for a part with no photo, and labelled as such: nothing
// here may pass for the product or its insides. They turn, so a part that
// pushes gets a drawing instead.
function Stand({ actuator: a }: { actuator: Actuator }) {
    if (isLinear(a)) return <><ActuatorThumb actuator={a} className="part-drawing" /><p>Illustration, not this model</p></>;
    return (
        <>
            <SceneFrame title="Generic actuator, not this model" poster={posterUrl("product-concept")} wake="auto" eager className="part-scene">
                {(state) => <SiteScene {...state} id="product-concept" explode={0} />}
            </SceneFrame>
            <p>Illustration, not this model</p>
        </>
    );
}
