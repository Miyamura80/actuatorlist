// DOM test for the robot-card thumbnail's photo/render fallback.
// `./happydom` must be imported first so the DOM globals exist before React
// and testing-library are evaluated.
import "./happydom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { RobotShowcase } from "../src/components/RobotShowcase";

beforeEach(() => window.history.replaceState({}, "", "/robots?view=cards"));
afterEach(cleanup);

describe("RobotThumb fallback", () => {
    test("renders the product photo for robots that have an image_url", () => {
        const { container } = render(<RobotShowcase />);
        const photos = container.querySelectorAll("img.robot-photo");
        // The dataset ships a photo for every robot, so every card shows one.
        expect(photos.length).toBeGreaterThan(0);
    });

    test("falls back to the rendered robot when the image fails to load", () => {
        const { container } = render(<RobotShowcase />);
        const thumb = container.querySelector(".robot-thumb");
        expect(thumb).not.toBeNull();

        const img = thumb?.querySelector("img.robot-photo");
        expect(img).not.toBeNull();
        expect(thumb?.getAttribute("data-photo")).toBe("true");

        // Simulate a broken hotlink: the CDN image 404s.
        fireEvent.error(img as HTMLImageElement);

        // The photo is replaced by the 3D render, not a broken icon.
        expect(thumb?.querySelector("img.robot-photo")).toBeNull();
        expect(thumb?.querySelector("img.cat-art")?.getAttribute("src")).toMatch(/^\/posters\/robot-/);
        expect(thumb?.getAttribute("data-photo")).toBe("false");
    });

    test("shows a plain tile when the drawing for its kind would mislead", () => {
        const { container } = render(<RobotShowcase />);
        // Proxie drives around on wheels, so the fixed-arm drawing is wrong for it.
        const thumb = container.querySelector("#robot-cobot-proxie .robot-thumb");
        expect(thumb?.textContent).toBe("No photo yet");
        expect(thumb?.querySelector("canvas")).toBeNull();
    });

    test("a humanoid with a reach but no height shows the reach under its own label", () => {
        const { container } = render(<RobotShowcase />);
        const labels = [...container.querySelectorAll("#robot-flexiv-mico-ultra dt")].map((dt) => dt.textContent);
        expect(labels).toContain("Reach");
        expect(labels).not.toContain("Height");
    });

    test("the Mech card says its payload is per arm", () => {
        const { container } = render(<RobotShowcase />);
        const payload = container.querySelector("#robot-dexterity-mech .robot-stats dd");
        expect(payload?.textContent).toBe("30.0 kgper arm");
    });
});
