import type { ReactNode } from "react";
import { StopThumb } from "../Thumbs";
import {
    ChainDots,
    DealsBars,
    Donut,
    ElementTiles,
    Montage,
    Network,
    Poster,
    PriceBars,
    RaiseBars,
    SegmentTiles,
    StageBars,
    StatusBar,
    TrlDots,
    TypeBars,
    WorldShade,
} from "./charts";
import { EU_MEMBERS, ND_MINING, POLICY_BY_JURISDICTION, STARTUP_COUNTRIES } from "./data";
import "./variants.css";

// /sc?variants: four thumbnail options per chain card, side by side, to pick from.

const POLICY_MAP: Record<string, number> = {
    ...Object.fromEntries(EU_MEMBERS.map((iso) => [iso, POLICY_BY_JURISDICTION.EU ?? 0])),
    ...Object.fromEntries(Object.entries(POLICY_BY_JURISDICTION).filter(([k]) => k !== "EU" && k !== "INTL")),
};

interface Option { name: string; note: string; view: ReactNode }

const ROWS: { label: string; options: Option[] }[] = [
    { label: "01 · Metals", options: [
        { name: "A · Mine scene", note: "3D poster: open-pit mine (current)", view: <Poster name="open-pit-mining-loop" alt="Open-pit mine" /> },
        { name: "B · Element tiles", note: "The six metals, heavy ones lit", view: <ElementTiles /> },
        { name: "C · Concentration", note: "China's share of Nd, mine to magnet", view: <StageBars /> },
        { name: "D · Mine map", note: "Nd mine output by country", view: <WorldShade values={ND_MINING} label="Neodymium mine output by country" /> },
    ] },
    { label: "02 · Metal startups", options: [
        { name: "A · Refinery scene", note: "3D poster: solvent extraction (current)", view: <Poster name="solvent-extraction-loop" alt="Solvent extraction" /> },
        { name: "B · Money raised", note: "One bar per startup, largest first", view: <RaiseBars /> },
        { name: "C · Where they are", note: "Startups per country", view: <WorldShade values={STARTUP_COUNTRIES} label="Metal startups by country" /> },
        { name: "D · By segment", note: "One block per startup", view: <SegmentTiles /> },
    ] },
    { label: "03 · Metal investors", options: [
        { name: "A · Waffle", note: "One square per investor (current)", view: <StopThumb thumb={{ chart: "investors" }} /> },
        { name: "B · Network", note: "Every deal, investor to startup", view: <Network /> },
        { name: "C · Deals per year", note: "Rounds with a named backer", view: <DealsBars /> },
        { name: "D · Ring", note: "Kinds of money around the total", view: <Donut /> },
    ] },
    { label: "04 · Manufacturing", options: [
        { name: "A · Magnet press", note: "3D poster (current)", view: <Poster name="magnet-press-loop" alt="Magnet press" /> },
        { name: "B · Sintering", note: "3D poster: sintering furnace", view: <Poster name="sintering-loop" alt="Sintering furnace" /> },
        { name: "C · Strain-wave joint", note: "3D poster: the precision chain's product", view: <Poster name="strain-wave-joint" alt="Exploded strain-wave joint" /> },
        { name: "D · Step chains", note: "Every step of both process chains", view: <ChainDots /> },
    ] },
    { label: "05 · Bill of materials", options: [
        { name: "A · Optimus linear", note: "3D poster (current)", view: <Poster name="bom-optimus-linear" alt="Exploded Optimus linear actuator" /> },
        { name: "B · Unitree QDD", note: "3D poster", view: <Poster name="bom-unitree-qdd" alt="Exploded Unitree QDD motor" /> },
        { name: "C · Strain-wave + frameless", note: "3D poster", view: <Poster name="bom-harmonic-frameless" alt="Exploded strain-wave cobot joint" /> },
        { name: "D · Prices", note: "The three teardowns' prices", view: <PriceBars /> },
    ] },
    { label: "06 · Alternatives", options: [
        { name: "A · Axial flux", note: "3D poster (current)", view: <Poster name="axial-flux-explode" alt="Exploded axial-flux motor" /> },
        { name: "B · McKibben muscle", note: "3D poster: artificial muscle", view: <Poster name="mckibben-loop" alt="McKibben artificial muscle" /> },
        { name: "C · Readiness", note: "Every technology by TRL, per family", view: <TrlDots /> },
        { name: "D · Four families", note: "Motor, muscle, hydraulic, drive", view: <Montage names={["synrm-explode", "hasel-loop", "eha-explode", "cycloidal-loop"]} /> },
    ] },
    { label: "07 · Policy", options: [
        { name: "A · Timeline", note: "Measures by year and lane (current)", view: <StopThumb thumb={{ chart: "policy" }} /> },
        { name: "B · Policy map", note: "Measures per country, EU spread to members", view: <WorldShade values={POLICY_MAP} label="Policy measures by country" /> },
        { name: "C · By type", note: "Export controls, tariffs, subsidies, standards", view: <TypeBars /> },
        { name: "D · In force", note: "Status of every measure", view: <StatusBar /> },
    ] },
];

export default function Variants() {
    return <section className="hub-section hub-variants" aria-label="Thumbnail options">
        <h2 className="hub-label">Thumbnail options · four per card</h2>
        {ROWS.map((row) => <div key={row.label} className="hub-var-row">
            <h3>{row.label}</h3>
            <div className="hub-var-grid">
                {row.options.map((o) => <figure key={o.name} className="hub-card">
                    <span className="hub-thumb">{o.view}</span>
                    <figcaption className="hub-body">
                        <span className="hub-name">{o.name}</span>
                        <span className="hub-unit">{o.note}</span>
                    </figcaption>
                </figure>)}
            </div>
        </div>)}
    </section>;
}
