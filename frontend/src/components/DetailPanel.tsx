import type { ReactNode } from "react";
import { evidenceFor, fieldCaveat } from "../../../src/catalog/evidence";
import type { Actuator } from "../types";
import { CATEGORY_MAP } from "../types";
import { bool, dash, list, num, price, voltage } from "../lib/format";
import { actuatorHref, robotsUsingActuator } from "../lib/robots";
import { ActuatorThumb } from "./ActuatorThumb";
import { makerOf } from "../../../src/brands";
import { CompanyLogo } from "./CompanyLogo";
import { CountryFlag } from "./CountryFlag";
import { COLUMN_MAP, isLinear, tierOf, withUnit } from "../lib/columns";
import { Drawer, type DrawerBack, SourcesFold } from "./ui/Drawer";
import { Fold } from "./ui/Fold";
import { PanelLink } from "./ui/PanelLink";
import { SpecSwitch } from "./ui/Switch";
import { TierSwap } from "./ui/Tier";

interface Props {
    actuator: Actuator | null;
    onClose: () => void;
    // Figures instead of icon levels, as the page around the panel has it.
    raw: boolean;
    onRaw: (raw: boolean) => void;
    // The robot panel this one took the place of.
    back?: DrawerBack;
    // Opens a robot in this panel's place, on the page that can.
    onRobot?: (robotId: string) => void;
}

interface Spec {
    label: string;
    value: ReactNode;
    // Catalog column whose icon level stands in for the figure.
    column?: string;
}

// Catalog fields for caveated specs that have no column of their own.
const evidenceFields: Record<string, string> = {
    Encoder: "encoder", Backdrivable: "backdrivable", Backlash: "backlash_arcmin",
};

const figure = (a: Actuator, key: string): Spec => ({ label: COLUMN_MAP[key].label, column: key, value: <b>{withUnit(COLUMN_MAP[key], a)}</b> });

// The four numbers read first; everything else waits in folds.
function headline(a: Actuator): Spec[] {
    if (isLinear(a)) return ["peak_force_n", "stroke_mm", "weight_g", "price_usd"].map((key) => figure(a, key));
    return [
        { label: "Peak torque", column: "peak_torque_nm", value: a.peak_torque_nm == null ? dash() : <><b>{num(a.peak_torque_nm, 1)}</b> N·m</> },
        { label: "Torque density", column: "torque_density_nm_per_kg", value: a.torque_density_nm_per_kg == null ? dash() : <><b>{num(a.torque_density_nm_per_kg, 1)}</b> N·m/kg</> },
        { label: "Weight", column: "weight_g", value: a.weight_g == null ? dash() : <><b>{num(a.weight_g)}</b> g</> },
        { label: "Price", column: "price_usd", value: <b>{price(a.price_usd)}</b> },
    ];
}

function specGroups(a: Actuator): { title: string; specs: Spec[] }[] {
    return [
        {
            title: "Mechanical",
            specs: isLinear(a) ? [
                ...["rated_force_n", "max_speed_mm_s", "force_density_n_per_kg"].map((key) => figure(a, key)),
                { label: "Gear ratio", value: a.gear_ratio ?? dash() },
                { label: "Backdrivable", value: bool(a.backdrivable) },
            ] : [
                { label: "Rated torque", column: "rated_torque_nm", value: a.rated_torque_nm == null ? dash() : `${num(a.rated_torque_nm, 1)} N·m` },
                { label: "Max speed", column: "max_speed_rpm", value: a.max_speed_rpm == null ? dash() : `${num(a.max_speed_rpm)} rpm` },
                { label: "Gear ratio", value: a.gear_ratio ?? dash() },
                { label: "Backdrivable", value: bool(a.backdrivable) },
                { label: "Backlash", value: a.backlash_arcmin == null ? dash() : `${num(a.backlash_arcmin, 1)} arcmin` },
                { label: "Repeatability", value: a.repeatability_arcmin == null ? dash() : `${num(a.repeatability_arcmin, 2)} arcmin` },
            ],
        },
        {
            title: "Electrical",
            specs: [
                { label: "Voltage", value: voltage(a.voltage_v) },
                { label: "Peak current", column: "peak_current_a", value: a.peak_current_a == null ? dash() : `${num(a.peak_current_a, 1)} A` },
                { label: "Power", column: "power_w", value: a.power_w == null ? dash() : `${num(a.power_w)} W` },
                ...(isLinear(a) ? [] : [{ label: "Torque constant", value: a.kt_nm_per_a == null ? dash() : `${num(a.kt_nm_per_a, 3)} N·m/A` }]),
                { label: "Encoder", value: a.encoder ?? dash() },
            ],
        },
        {
            title: "Control",
            specs: [
                { label: "Comms", value: list(a.comm) },
                { label: "Control modes", value: list(a.control_modes) },
                { label: "Integrated driver", value: bool(a.integrated_driver) },
                { label: "IP rating", value: a.ip_rating ?? dash() },
            ],
        },
        {
            title: "Cost and origin",
            specs: [
                ...(isLinear(a) ? [] : [{ label: "$ / peak N·m", column: "price_per_nm", value: a.price_per_nm == null ? dash() : `$${num(a.price_per_nm, 1)}` }]),
                { label: "Origin", value: a.country ? <CountryFlag country={a.country} /> : dash() },
            ],
        },
    ];
}

function SpecList({ a, specs, raw, className }: { a: Actuator; specs: Spec[]; raw: boolean; className: string }) {
    return (
        <dl className={className}>
            {specs.map((s) => {
                const caveat = fieldCaveat(a, s.column ?? evidenceFields[s.label] ?? s.label);
                return (
                    <div className="spec" key={s.label}>
                        <dt>{s.label}</dt>
                        <dd><Figure a={a} spec={s} raw={raw} />{caveat && <small style={{ display: "block" }}>{caveat}</small>}</dd>
                    </div>
                );
            })}
        </dl>
    );
}

function Figure({ a, spec, raw }: { a: Actuator; spec: Spec; raw: boolean }) {
    const column = spec.column ? COLUMN_MAP[spec.column] : undefined;
    const level = column ? tierOf(column, a) : null;
    if (raw || !column?.tiers || !level) return spec.value;
    // Keyed, so a figure uncovered for one part is covered again for the next.
    return <TierSwap key={a.id} icon={column.tiers.icon} level={level}>{spec.value}</TierSwap>;
}

export function DetailPanel({ actuator, onClose, raw, onRaw, back, onRobot }: Props) {
    if (!actuator) return null;
    const a = actuator;
    const cat = CATEGORY_MAP[a.category];
    const evidence = evidenceFor(a);
    const usedIn = robotsUsingActuator(a.id);
    const evidenceClass = evidence.label.startsWith("Catalog headline specs spot-checked:") ? "verified-note" : "evidence-note";
    const notes = [...evidence.caveats, ...(a.notes ? [a.notes] : [])];
    return (
        <Drawer
            id={a.id}
            name={a.name}
            chip={{ label: cat?.label ?? a.category, hue: cat?.hue ?? 210 }}
            maker={<><CompanyLogo name={makerOf(a.brand)} size={20} />{a.brand}</>}
            path={actuatorHref(a.id)}
            onClose={onClose}
            back={back}
            replaces={back && { focusHref: null }}
        >
            {/* Keyed, so one part's failed photo never hides the next one's. */}
            <div className="drawer-photo">
                <ActuatorThumb key={a.id} actuator={a} />
            </div>

            <p className={evidenceClass}>{evidence.label}</p>

            <SpecSwitch raw={raw} onRaw={onRaw} />
            <SpecList a={a} raw={raw} specs={headline(a)} className="drawer-headline" />

            <div className="drawer-links">
                {a.product_url && (
                    <a className="cta-primary" href={a.product_url} data-measure-event="manufacturer_click" data-product-id={a.id} data-measure-surface="drawer" target="_blank" rel="noopener noreferrer">
                        Product page
                    </a>
                )}
                <a href={actuatorHref(a.id)}>All specs</a>
                {a.datasheet_url && (
                    <a href={a.datasheet_url} data-measure-event="datasheet_click" data-product-id={a.id} data-measure-surface="drawer" target="_blank" rel="noopener noreferrer">
                        Datasheet
                    </a>
                )}
            </div>

            {specGroups(a).map((g) => (
                <Fold key={g.title} title={g.title} count={g.specs.length}>
                    <SpecList a={a} raw={raw} specs={g.specs} className="spec-grid" />
                </Fold>
            ))}

            {usedIn.length > 0 && (
                <Fold title="Used in" count={usedIn.length}>
                    <p className="drawer-used-in">
                        {usedIn.map((r) => {
                            const href = `/robots#${encodeURIComponent(r.id)}`;
                            return onRobot
                                ? <PanelLink key={r.id} href={href} onOpen={() => onRobot(r.id)}>{r.name}</PanelLink>
                                : <a key={r.id} href={href}>{r.name}</a>;
                        })}
                    </p>
                </Fold>
            )}

            {notes.length > 0 && (
                <Fold title="Notes" count={notes.length}>
                    {notes.map((note) => <p className="drawer-notes" key={note}>{note}</p>)}
                </Fold>
            )}

            <SourcesFold sources={a.sources ?? []} />
        </Drawer>
    );
}
