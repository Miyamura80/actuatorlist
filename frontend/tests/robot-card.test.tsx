// Robot cards on /robots: levels instead of figures, motors folded away, and
// catalog motors opening in the side panel.
import "./happydom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { RobotShowcase } from "../src/components/RobotShowcase";

beforeEach(() => window.history.replaceState({}, "", "/robots?view=cards"));
afterEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/robots");
});

const card = (id: string) => {
    const view = render(<RobotShowcase />);
    const el = view.container.querySelector(`#robot-${id}`);
    if (!el) throw new Error(id);
    return { ...view, card: el };
};

describe("robot card", () => {
    test("price and weight show as levels, with the figure behind them", () => {
        const { card: c } = card("i2rt-yam");
        const swap = c.querySelector(".robot-price .tier-swap");
        expect(swap?.querySelector(".tier-usd")?.getAttribute("data-n")).toBe("1");
        expect(swap?.textContent).toBe("$2,999");
        fireEvent.click(swap as Element);
        expect(swap?.getAttribute("aria-pressed")).toBe("true");
        expect(c.querySelector(".robot-stats .tier-mass")).not.toBeNull();
    });

    test("a robot with no price keeps its words", () => {
        const { card: c } = card("cobot-proxie");
        expect(c.querySelector(".robot-price")?.textContent).toBe("Quote");
        expect(c.querySelector(".robot-price .tier")).toBeNull();
        expect(c.textContent).toContain("Per-joint motor list not published yet.");
    });

    test("the motor list starts closed behind its count", () => {
        const { container } = render(<RobotShowcase />);
        const fold = (id: string) => container.querySelector(`#robot-${id} details.robot-loadout`);
        expect(fold("i2rt-yam")?.hasAttribute("open")).toBe(false);
        expect(fold("i2rt-yam")?.querySelector("summary")?.textContent).toBe("6 motors, 2 types");
        expect(fold("boston-dynamics-spot")?.querySelector("summary")?.textContent).toBe("12 motors, not named");
    });

    test("a catalog motor opens the side panel; a modified click follows the link", () => {
        const { card: c, getByRole, queryByRole } = card("i2rt-yam");
        const link = c.querySelector('.motor-name[data-catalog="true"]') as HTMLAnchorElement;
        expect(link.getAttribute("href")).toStartWith("/actuators/");
        // A browser opens this in a new tab; happy-dom would leave the page.
        let followed = false;
        window.addEventListener("click", (e) => {
            followed = !e.defaultPrevented;
            e.preventDefault();
        }, { once: true });
        fireEvent.click(link, { ctrlKey: true });
        expect(followed).toBe(true);
        expect(queryByRole("dialog")).toBeNull();
        expect(fireEvent.click(link)).toBe(false);
        expect(getByRole("dialog")).toBeTruthy();
        // Asking the panel for figures uncovers the cards too.
        fireEvent.click(within(getByRole("dialog")).getByRole("button", { name: "Numbers" }));
        expect(c.querySelector(".robot-price")?.textContent).toBe("$2,999");
        expect(c.querySelector(".tier")).toBeNull();
        fireEvent.keyDown(document, { key: "Escape" });
        expect(queryByRole("dialog")).toBeNull();
    });
});
