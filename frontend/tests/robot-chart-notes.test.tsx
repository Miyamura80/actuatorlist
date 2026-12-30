// The /robots charts name the robots they leave out in an asterisk footnote
// beside the chart title, closed until asked for.
import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { RobotCharts } from "../src/components/robots/RobotCharts";
import { ROBOTS, runtimeHours } from "../src/lib/robots";
import type { Robot } from "../src/types";

afterEach(cleanup);

const names = (robots: readonly Robot[]) => robots.map((r) => r.name).join(", ");
const unpriced = ROBOTS.filter((r) => r.price_usd == null);

function note(robots: readonly Robot[], title: string) {
    const view = render(<RobotCharts robots={robots} />);
    const card = view.getByRole("heading", { name: title }).closest(".hi-card") as HTMLElement;
    const button = within(card).queryByRole("button", { name: `Robots left out of the ${title} chart` });
    const id = button?.getAttribute("aria-describedby");
    const text = id ? document.getElementById(id) : null;
    return { button: button as HTMLElement, text, pop: card.querySelector(".info-tip-pop") as HTMLElement };
}

test("the footnote names every robot without a price and starts closed", () => {
    expect(unpriced.length).toBeGreaterThan(0);
    const { text, pop } = note(ROBOTS, "Price");
    expect(text?.textContent).toBe(`Price not published: ${names(unpriced)}.`);
    expect(pop.hidden).toBe(true);
});

test("runtime keeps mains-powered robots apart from unpublished ones", () => {
    const skipped = ROBOTS.filter((r) => runtimeHours(r) == null);
    const mains = skipped.filter((r) => r.power === "mains");
    const unpublished = skipped.filter((r) => r.power !== "mains");
    const { text } = note(ROBOTS, "Runtime");
    expect([...(text?.children ?? [])].map((c) => c.textContent)).toEqual([
        `Mains-powered, no runtime: ${names(mains)}.`,
        `Runtime not published: ${names(unpublished)}.`,
    ]);
});

test("a chart that leaves nobody out has no icon", () => {
    const { button, pop } = note(ROBOTS.filter((r) => r.price_usd != null), "Price");
    expect(button).toBeNull();
    expect(pop).toBeNull();
});

test("the list follows the robots on show", () => {
    const quadrupeds = ROBOTS.filter((r) => r.kind === "quadruped");
    const skipped = quadrupeds.filter((r) => r.price_usd == null);
    expect(skipped.length).toBeGreaterThan(0);
    expect(note(quadrupeds, "Price").text?.textContent).toBe(`Price not published: ${names(skipped)}.`);
});

test("keyboard focus and a click open it, Escape closes it", () => {
    const { button, pop } = note(ROBOTS, "Price");
    fireEvent.focus(button);
    expect(pop.hidden).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(pop.hidden).toBe(true);
    fireEvent.click(button);
    expect(pop.hidden).toBe(false);
});
