import type { ReactNode } from "react";
import { fieldCaveat, isPlaceholder } from "../../../../src/catalog/evidence";
import { InfoTip } from "../../components/ui/InfoTip";
import { voltage } from "../../lib/format";
import type { Actuator } from "../../types";
import { backdrivable, buses, CONTROL_MODES, modeLetters } from "../actuators/facets";

interface Fact {
    field: string;
    label: string;
    // Drawn on a 24-unit grid in the site's line style.
    path: string;
    value: (a: Actuator) => ReactNode;
}

const yesNo = (v: boolean | null) => (v == null ? null : v ? "Yes" : "No");

// What has to match exactly, so always in words and never as a level.
const FACTS: Fact[] = [
    { field: "gear_ratio", label: "Gear ratio", path: "M9 4a5 5 0 1 0 0 10A5 5 0 0 0 9 4ZM17 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM9 8.5v1", value: (a) => a.gear_ratio },
    { field: "voltage_v", label: "Voltage", path: "M13 3 5 14h6l-1 7 8-11h-6Z", value: (a) => (a.voltage_v == null || a.voltage_v === "" ? null : voltage(a.voltage_v)) },
    { field: "comm", label: "Bus", path: "M3 12h18M7 12V6M17 12V6M12 12v6M5 3h4v3H5ZM15 3h4v3h-4ZM10 18h4v3h-4Z", value: (a) => buses(a).join(", ") || null },
    { field: "control_modes", label: "Control", path: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4", value: (a) => modeLetters(a).map((l) => CONTROL_MODES[l]).join(", ") || null },
    { field: "encoder", label: "Encoder", path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v5M12 16v5M3 12h5M16 12h5M12 11.5v1", value: (a) => (isPlaceholder(a, "encoder") ? null : a.encoder) },
    { field: "integrated_driver", label: "Driver built in", path: "M6 6h12v12H6ZM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3", value: (a) => yesNo(a.integrated_driver) },
    { field: "backdrivable", label: "Backdrivable", path: "M4 9h13l-4-4M20 15H7l4 4", value: (a) => yesNo(backdrivable(a)) },
    { field: "backlash_arcmin", label: "Backlash", path: "M12 20 5 5M12 20l7-15M7.5 9.5a10 10 0 0 1 9 0", value: (a) => (a.backlash_arcmin == null || isPlaceholder(a, "backlash_arcmin") ? null : `${a.backlash_arcmin} arcmin`) },
    { field: "ip_rating", label: "Sealing", path: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z", value: (a) => a.ip_rating ?? null },
];

export function Facts({ actuator: a }: { actuator: Actuator }) {
    const known = FACTS.map((f) => ({ ...f, text: f.value(a) })).filter((f) => f.text !== null);
    if (known.length === 0) return null;
    return (
        <dl className="part-facts">
            {known.map((f) => {
                const caveat = fieldCaveat(a, f.field);
                return (
                    <div key={f.field} data-field={f.field}>
                        <dt>
                            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={f.path} /></svg>
                            {f.label}
                        </dt>
                        <dd>{f.text}{caveat && <InfoTip label={`About this ${f.label.toLowerCase()}`} mark="asterisk">{caveat}</InfoTip>}</dd>
                    </div>
                );
            })}
        </dl>
    );
}
