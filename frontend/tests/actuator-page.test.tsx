import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ACTUATORS } from "../src/lib/data";
import { COLUMN_MAP } from "../src/lib/columns";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";
import { nearest, peersOf, profile, spread, standing } from "../src/pages/actuator/profile";

afterEach(cleanup);
const part = (id: string) => ACTUATORS.find((a) => a.id === id)!;

test("a standing counts checked parts of the same type, best way up", () => {
    const a = part("cubemars-ak80-9");
    const peers = peersOf(a);
    expect(peers.every((p) => p.verified && p.category === a.category && p.id !== a.id)).toBe(true);
    const weight = standing(a, COLUMN_MAP.weight_g)!;
    expect(weight.ahead).toBe(peers.filter((p) => p.weight_g !== null && p.weight_g > a.weight_g!).length);
    for (const x of ACTUATORS) for (const s of profile(x)) if (s) expect(s.at >= 0 && s.at <= 1).toBe(true);
});

test("an unpublished figure has no standing, no mark and no tile", () => {
    const a = part("genius-control-jm049-i12");
    expect(a.weight_g).toBeNull();
    expect(spread(a, COLUMN_MAP.weight_g)).toBeNull();
    const view = render(<ActuatorPage id={a.id} />);
    expect(view.container.querySelector('.part-tile[data-field="weight_g"]')).toBeNull();
    expect(view.container.querySelectorAll(".part-tip")).toHaveLength(profile(a).filter(Boolean).length);
    expect(view.container.querySelector(".part-radar svg")?.getAttribute("aria-label")).toContain("Lightness: not published");
});

test("a radar axis names its figure and lights the matching tile", () => {
    const view = render(<ActuatorPage id="genius-control-jm049-i12" />);
    fireEvent.click(view.getByRole("button", { name: "Speed" }));
    expect(view.container.querySelector(".part-radar figcaption")?.textContent).toContain("416 rpm faster than");
    expect(view.container.querySelector('.part-tile[data-field="max_speed_rpm"]')?.getAttribute("data-on")).toBe("true");
});

test("figures sit behind icon levels until numbers are asked for", () => {
    const view = render(<ActuatorPage id="genius-control-jm049-i12" />);
    const tile = view.container.querySelector('.part-tile[data-field="max_speed_rpm"]')!;
    expect(tile.querySelector(".tier")).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Numbers" }));
    expect(tile.querySelector(".tier")).toBeNull();
    expect(tile.textContent).toContain("416 rpm");
});

test("the closest parts share the type and never include the part itself", () => {
    for (const a of ACTUATORS) for (const b of nearest(a)) {
        expect(b.category).toBe(a.category);
        expect(b.id).not.toBe(a.id);
    }
});
