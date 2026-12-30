// The /robots kind filter: picture tabs per robot type, ?kind= narrows the cards,
// and quadrupeds without a photo fall back to the drawn quadruped.
import "./happydom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { RobotShowcase } from "../src/components/RobotShowcase";
import { ACTUATORS } from "../src/lib/data";
import { ROBOTS } from "../src/lib/robots";

beforeEach(() => window.history.replaceState({}, "", "/robots?view=cards"));
afterEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/robots");
});

const quadrupeds = ROBOTS.filter((r) => r.kind === "quadruped");

describe("robot kind filter", () => {
    test("offers All plus one picture tab per kind, with counts", () => {
        const { getByRole } = render(<RobotShowcase />);
        const group = getByRole("group", { name: "Robot type" });
        const labels = [...group.querySelectorAll("button")].map((b) => b.textContent);
        expect(labels).toEqual([
            `All ${ROBOTS.length}`,
            `Humanoids ${ROBOTS.filter((r) => r.kind === "humanoid").length}`,
            `Robot arms ${ROBOTS.filter((r) => r.kind === "robot_arm").length}`,
            `Quadrupeds ${quadrupeds.length}`,
        ]);
    });

    test("?kind=quadruped shows only quadruped cards", () => {
        window.history.replaceState({}, "", "/robots?view=cards&kind=quadruped");
        const { container } = render(<RobotShowcase />);
        const cards = container.querySelectorAll(".robot-card");
        expect(cards.length).toBe(quadrupeds.length);
        expect(container.querySelector(".robot-group-title")?.textContent).toContain("Quadrupeds");
        // A photo where there is one, the render where there is not.
        for (const r of quadrupeds)
            expect(container.querySelector(`#robot-${r.id} .robot-thumb`)?.getAttribute("data-photo")).toBe(String(Boolean(r.image_url)));
    });

    test("clicking a tab filters, and All clears it", () => {
        const { container, getByRole } = render(<RobotShowcase />);
        fireEvent.click(getByRole("button", { name: /^Quadrupeds/ }));
        expect(window.location.search).toBe("?view=cards&kind=quadruped");
        expect(container.querySelectorAll(".robot-card").length).toBe(quadrupeds.length);
        fireEvent.click(getByRole("button", { name: /^All/ }));
        expect(container.querySelectorAll(".robot-card").length).toBe(ROBOTS.length);
    });

    test("each tab shows its robot, and All shows every one", () => {
        const { getByRole } = render(<RobotShowcase />);
        const kinds = [...getByRole("group", { name: "Robot type" }).querySelectorAll("button")].map((b) =>
            [...b.querySelectorAll("img")].map((i) => i.getAttribute("data-kind")),
        );
        expect(kinds).toEqual([["humanoid", "robot_arm", "quadruped"], ["humanoid"], ["robot_arm"], ["quadruped"]]);
    });

    test("a picked type links to the catalog's actuators for it; All has no such link", () => {
        const { container, getByRole } = render(<RobotShowcase />);
        expect(container.querySelector(".kind-actuators")).toBeNull();
        fireEvent.click(getByRole("button", { name: /^Humanoids/ }));
        const n = ACTUATORS.filter((a) => a.use_cases?.includes("humanoid_joint")).length;
        const link = getByRole("link", { name: `${n} actuators for humanoids →` });
        expect(link.getAttribute("href")).toBe("/actuators?use=humanoid_joint");
    });

    test("a chart bar jumps to the card and keeps the kind filter", () => {
        window.history.replaceState({}, "", "/robots?view=cards&kind=quadruped");
        const { container } = render(<RobotShowcase />);
        const bar = container.querySelector(".bar-g");
        expect(bar).not.toBeNull();
        fireEvent.click(bar as Element);
        expect(window.location.search).toBe("?view=cards&kind=quadruped");
        // The hash names a quadruped shown in the filtered view, and its card exists.
        const id = window.location.hash.slice(1);
        expect(quadrupeds.map((r) => r.id)).toContain(id);
        expect(container.querySelector(`#robot-${id}`)).not.toBeNull();
    });

    test("unnamed joint motors read as such, with role and count", () => {
        window.history.replaceState({}, "", "/robots?view=cards&kind=quadruped");
        const { container } = render(<RobotShowcase />);
        const spot = container.querySelector("#robot-boston-dynamics-spot");
        const rows = [...(spot?.querySelectorAll(".motor-row") ?? [])].map((r) => r.textContent);
        expect(rows).toEqual([
            "4× motor not namedHip x (abduction)",
            "4× motor not namedHip y (flexion)",
            "4× motor not namedKnee",
        ]);
    });
});
