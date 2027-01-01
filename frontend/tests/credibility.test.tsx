import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ACTUATORS } from "../src/lib/data";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";

import { DetailPanel } from "../src/components/DetailPanel";
import { evidenceFor, isReducerFamily } from "../../src/catalog/evidence";

afterEach(cleanup);

test("detail publishes bounded evidence for every unchanged record", () => {
    const original = JSON.stringify(ACTUATORS);
    for (const a of ACTUATORS) {
        const detail = render(<DetailPanel actuator={a} onClose={() => {}} raw={false} onRaw={() => {}} />);
        expect(detail.container.textContent).toContain(evidenceFor(a).label);
        cleanup();
    }
    expect(JSON.stringify(ACTUATORS)).toBe(original);
});

test("conflicting fields and reducer placeholders are qualified beside their values", () => {
    const ids = ["cubemars-ak80-9", "leaderdrive-lcs", "leaderdrive-lhd", "leaderdrive-lhs", "nidec-flexwave-wpg", "nidec-smart-flexwave-srh"];
    for (const id of ids) {
        const a = ACTUATORS.find((record) => record.id === id)!;
        const detail = render(<DetailPanel actuator={a} onClose={() => {}} raw={false} onRaw={() => {}} />);
        const fields = Array.from(detail.container.querySelectorAll('.spec'));
        for (const label of id === 'cubemars-ak80-9' ? ['Weight', 'Encoder', 'Torque density'] : ['Backdrivable', 'Backlash', 'Encoder']) {
            expect(fields.find((field) => field.querySelector('dt')?.textContent === label)?.querySelector('dd')?.textContent).toMatch(id === 'cubemars-ak80-9' ? /Revision conflict/ : /Legacy catalog placeholder; not measured/);
        }
        cleanup();
    }
});

test("theoretical peak torque is flagged beside the value in the drawer", () => {
    const a = ACTUATORS.find((record) => record.id === "minebeamitsumi-bldc130-frameless")!;
    const detail = render(<DetailPanel actuator={a} onClose={() => {}} raw={false} onRaw={() => {}} />);
    const field = Array.from(detail.container.querySelectorAll(".spec")).find((el) => el.querySelector("dt")?.textContent === "Peak torque");
    expect(field?.querySelector("dd")?.textContent).toContain("theoretical stall torque");
});

test("the actuator page qualifies conflicting and family values beside them", () => {
    for (const a of ACTUATORS.filter((a) => a.id === "cubemars-ak80-9" || isReducerFamily(a.id))) {
        const view = render(<ActuatorPage id={a.id} />);
        expect(view.container.querySelector(".part-heading")?.textContent).toContain(evidenceFor(a).label);
        for (const field of a.id === "cubemars-ak80-9" ? ["weight_g", "torque_density_nm_per_kg", "encoder"] : ["gear_ratio"]) {
            expect(view.container.querySelector(`[data-field="${field}"]`)?.textContent).toContain(a.id === "cubemars-ak80-9" ? "Revision conflict" : "Family-level");
        }
        cleanup();
    }
});

test("a part with no photo gets a drawing that says it is not the product", () => {
    for (const a of ACTUATORS) {
        const view = render(<ActuatorPage id={a.id} />);
        const photo = view.container.querySelector(".part-photo")!;
        if (a.image_url) expect(photo.querySelector("img")?.getAttribute("src")).toBe(a.image_url);
        else {
            expect(photo.textContent).toContain("Illustration, not this model");
            expect(photo.querySelector(".part-scene .x3-stage > *, svg.part-drawing")).not.toBeNull();
        }
        cleanup();
    }
});
