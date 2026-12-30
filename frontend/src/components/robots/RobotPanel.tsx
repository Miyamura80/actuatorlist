import type { ReactNode } from "react";
import { IMAGE_LICENCES } from "../../../../src/catalog/image-credit";
import { num } from "../../lib/format";
import { KIND_HUE, KIND_NAME, liftRatio, motorCount, payloadNote, robotPanelHref, totalPeakTorque } from "../../lib/robots";
import type { Robot } from "../../types";
import { CompanyLogo } from "../CompanyLogo";
import { CountryFlag } from "../CountryFlag";
import { Drawer, SourcesFold } from "../ui/Drawer";
import { Fold } from "../ui/Fold";
import { SpecSwitch } from "../ui/Switch";
import { Level, PAYLOAD_CUTS, PRICE_CUTS, priceLabel, runtimeLabel, TORQUE_CUTS, WEIGHT_CUTS } from "./figures";
import { RobotFacts } from "./RobotFacts";
import { RobotLoadout } from "./RobotLoadout";
import { RobotThumb } from "./RobotThumb";

interface Spec {
    label: string;
    value: ReactNode;
    note?: string | null;
}

const figure = (value: number | null | undefined, unit: string, digits = 0) =>
    value == null ? "–" : <><b>{num(value, digits)}</b> {unit}</>;

// The four numbers read first, as icon levels until figures are asked for.
function headline(r: Robot, raw: boolean): Spec[] {
    const torque = totalPeakTorque(r);
    return [
        { label: "Price", value: <Level icon="usd" value={r.price_usd} cuts={PRICE_CUTS} raw={raw}><b data-long={priceLabel(r).length > 9 || undefined}>{priceLabel(r)}</b></Level> },
        { label: "All joints, peak", value: <Level icon="turn" value={torque} cuts={TORQUE_CUTS} raw={raw}>{figure(torque, "N·m")}</Level> },
        { label: "Weight", value: <Level icon="mass" value={r.weight_kg} cuts={WEIGHT_CUTS} raw={raw}>{figure(r.weight_kg, "kg", 2)}</Level> },
        { label: "Payload", value: <Level icon="lift" value={r.payload_kg} cuts={PAYLOAD_CUTS} raw={raw}>{figure(r.payload_kg, "kg", 1)}</Level>, note: payloadNote(r) },
    ];
}

// The rest. A size nobody published, or that means nothing for this type of
// robot, is left out.
function specs(r: Robot): Spec[] {
    const lift = liftRatio(r);
    const size: Spec[] = [
        ...(r.height_m == null ? [] : [{ label: "Height", value: `${num(r.height_m, 2)} m` }]),
        ...(r.reach_mm == null ? [] : [{ label: r.kind === "humanoid" ? "Arm reach" : "Reach", value: `${num(r.reach_mm)} mm` }]),
        ...(r.top_speed_mps == null ? [] : [{ label: "Top speed", value: `${num(r.top_speed_mps, 1)} m/s` }]),
    ];
    return [
        { label: "DOF", value: r.dof ?? "–" },
        { label: "Actuators", value: motorCount(r) || "–" },
        ...size,
        { label: "Payload ÷ weight", value: lift == null ? "–" : lift.toFixed(2), note: lift == null ? null : payloadNote(r) },
        { label: "Runtime", value: runtimeLabel(r), note: r.runtime_note },
    ];
}

function SpecList({ rows, className }: { rows: Spec[]; className: string }) {
    return (
        <dl className={className}>
            {rows.map((s) => (
                <div className="spec" key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>{s.value}{s.note && <small className="robot-stat-note">{s.note}</small>}</dd>
                </div>
            ))}
        </dl>
    );
}

interface Props {
    robot: Robot;
    onClose: () => void;
    raw: boolean;
    onRaw: (raw: boolean) => void;
    // Opens a catalog motor in this panel's place.
    onMotor: (actuatorId: string) => void;
    still?: boolean;
    focusHref?: string;
}

// Author, licence and original, for photos that ask for a credit.
function PhotoCredit({ robot: r }: { robot: Robot }) {
    const c = r.image_credit;
    if (!r.image_url || !c) return null;
    const licenceUrl = IMAGE_LICENCES[c.licence];
    return (
        <p className="photo-credit">
            <a href={c.source_url} target="_blank" rel="noopener noreferrer">Photo: {c.author}</a>
            {" · "}
            {licenceUrl ? <a href={licenceUrl} target="_blank" rel="noopener noreferrer">{c.licence}</a> : c.licence}
            {r.image_crop && ", cropped"}
        </p>
    );
}

// One robot in the side panel: its photo, four big numbers, then its motors.
export function RobotPanel({ robot: r, onClose, raw, onRaw, onMotor, still, focusHref }: Props) {
    const rest = specs(r);
    return (
        <Drawer
            id={r.id}
            name={r.name}
            chip={{ label: KIND_NAME[r.kind], hue: KIND_HUE[r.kind] }}
            maker={<><CompanyLogo name={r.brand} size={20} /><CountryFlag country={r.country} />{r.brand}</>}
            path={robotPanelHref(r.id)}
            onClose={onClose}
            still={still}
            focusHref={focusHref}
        >
            {/* Keyed, so nothing uncovered or failed for one robot carries to the next. */}
            <div className="robot-panel" key={r.id}>
                <div className="drawer-photo"><RobotThumb robot={r} /></div>
                <PhotoCredit robot={r} />
                <p className="robot-summary">{r.summary}</p>

                <SpecSwitch raw={raw} onRaw={onRaw} />
                <SpecList rows={headline(r, raw)} className="drawer-headline" />

                <RobotFacts robot={r} />
                {r.product_url && (
                    <div className="drawer-links">
                        <a className="cta-primary" href={r.product_url} target="_blank" rel="noopener noreferrer">Product page</a>
                    </div>
                )}

                <RobotLoadout robot={r} onOpen={onMotor} defaultOpen />
                <Fold title="Specs" count={rest.length}>
                    <SpecList rows={rest} className="spec-grid" />
                </Fold>
                {r.notes && <Fold title="Notes"><p className="drawer-notes">{r.notes}</p></Fold>}
                <SourcesFold sources={r.sources} />
            </div>
        </Drawer>
    );
}
