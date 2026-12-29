import type { ReactNode } from "react";
import { FlagBars, FlagMap, FlagTimeline, FlagWall, PricedExplode, PricedGrid, PricedLayout, PricedStacks, Render } from "./charts";
import "./variants.css";

// /sc?variants: four thumbnail options per chain card, side by side, to pick
// from. Metals is settled, so it is not listed.

interface Option { name: string; note: string; view: ReactNode }

const ROWS: { label: string; options: Option[] }[] = [
    { label: "02 · Metal startups", options: [
        { name: "A · Launch", note: "Lift-off", view: <Render name="startups-launch" alt="Rocket lifting off its pad" /> },
        { name: "B · Fleet", note: "One rocket per startup, height = money raised", view: <Render name="startups-fleet" alt="Eleven rockets climbing by money raised" /> },
        { name: "C · Orbital refinery", note: "The station's ring is a magnet rotor", view: <Render name="startups-station" alt="Ring-shaped space station above a planet" /> },
        { name: "D · Asteroid mine", note: "A lander drilling for metal", view: <Render name="startups-asteroid" alt="Lander drilling an asteroid" /> },
    ] },
    { label: "03 · Metal investors", options: [
        { name: "A · Coin stacks", note: "One coin per deal, one stack per year", view: <Render name="investors-coins" alt="Coin stacks growing by year" /> },
        { name: "B · Vault", note: "Bullion behind an open door", view: <Render name="investors-vault" alt="Open bank vault with metal bars" /> },
        { name: "C · Cash", note: "Banknote bundles", view: <Render name="investors-notes" alt="Stacked bundles of banknotes" /> },
        { name: "D · Dollar sign", note: "One coin on the floor per investor", view: <Render name="investors-sign" alt="Large steel dollar sign among coins" /> },
    ] },
    { label: "04 · Manufacturing", options: [
        { name: "A · Robot line", note: "Arms picking motors off a conveyor", view: <Render name="making-line" alt="Robot arms over a conveyor of motors" /> },
        { name: "B · Gear cutting", note: "Milling a ring gear", view: <Render name="making-milling" alt="Machine cutting a ring gear, sparks flying" /> },
        { name: "C · Magnet press", note: "Hydraulic press and outfeed belt", view: <Render name="making-press" alt="Hydraulic press over magnet blanks" /> },
        { name: "D · Whole plant", note: "Factory with the front open", view: <Render name="making-plant" alt="Factory seen from above with two motor lines" /> },
    ] },
    { label: "05 · Bill of materials", options: [
        { name: "A · Parts on coins", note: "Optimus: one coin per $20 of cost", view: <PricedStacks /> },
        { name: "B · Priced explode", note: "Optimus: each group with its price", view: <PricedExplode /> },
        { name: "C · Laid out", note: "Strain-wave joint: three priced groups", view: <PricedLayout /> },
        { name: "D · Price grid", note: "Optimus: four groups, four prices", view: <PricedGrid /> },
    ] },
    { label: "06 · Alternatives", options: [
        { name: "A · Line-up", note: "Motor, muscle, hydraulic, drive on one plinth", view: <Render name="alts-lineup" alt="Four alternative actuators on a plinth" /> },
        { name: "B · Four tiles", note: "Your 6D, redone as one matching set", view: <Render name="alts-quad" alt="Four alternative actuators in a grid" /> },
        { name: "C · No neodymium", note: "The four around a crossed-out magnet", view: <Render name="alts-around" alt="Four actuators around a crossed-out neodymium magnet" /> },
        { name: "D · On one shaft", note: "All four strung together", view: <Render name="alts-shaft" alt="Four actuators on one shaft" /> },
    ] },
    { label: "07 · Policy", options: [
        { name: "A · Flag timeline", note: "Measures by start year", view: <FlagTimeline /> },
        { name: "B · Flag map", note: "Measures per country", view: <FlagMap /> },
        { name: "C · Flag bars", note: "Measures per country, by type", view: <FlagBars /> },
        { name: "D · Flag wall", note: "One flag per measure, dim = not in force", view: <FlagWall /> },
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
