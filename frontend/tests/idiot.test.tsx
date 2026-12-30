import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Idiot } from "../src/pages/supply-chain/idiot/Idiot";
import { type Mountain, cupScenes, layout, rowsOf } from "../src/pages/supply-chain/idiot/tiles";

afterEach(cleanup);

test("shows each joint's index, the split and the ways to shrink it", () => {
    const view = render(<Idiot />);
    const text = view.container.textContent ?? "";
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe("The idiot index");
    for (const index of ["~35x", "~118x", "~176x", "~273x", "~7,469x"]) expect(text).toContain(index);
    for (const word of ["Waste", "Real work", "Not known"]) expect(text).toContain(word);
    expect(view.container.querySelectorAll(".ix-cuts li")).toHaveLength(4);
    expect(view.container.querySelector('a[href="/bom"]')).toBeTruthy();
    expect(view.container.querySelector('a[href="/manufacturing"]')).toBeTruthy();
    expect(text).not.toContain(String.fromCharCode(0x2014));
    // Off-screen pictures cannot take keyboard focus.
    expect(view.container.querySelectorAll(".ix-panel[inert]")).toHaveLength(2);
});

test("the cup can be cut and put back", () => {
    const view = render(<Idiot />);
    fireEvent.click(view.getByRole("button", { name: "Cut the cup" }));
    fireEvent.click(view.getByRole("button", { name: "Show the block" }));
    expect(view.getByRole("button", { name: "Cut the cup" })).toBeTruthy();
});

const mountain = (id: string, metal: number, total: number): Mountain => ({
    id,
    bands: [...new Array(metal).fill("metal"), ...new Array(total - metal).fill("unknown")],
});

test("a mountain stands on its metal and shows every dollar", () => {
    expect(rowsOf(mountain("a", 2, 10))).toEqual([2, 3, 4, 1]);
    for (const [width, height, minCell] of [[288, 330, 138], [358, 600, 100], [1072, 600, 100]] as const) {
        const scene = layout([mountain("a", 2, 69), mountain("b", 5, 1440)], { width, height, minCell, labelHeight: 90 });
        expect(scene.tiles).toHaveLength(1509);
        expect(scene.height).toBeLessThanOrEqual(height);
        for (const t of scene.tiles) {
            expect(t.x).toBeGreaterThanOrEqual(-0.01);
            expect(t.x + t.size).toBeLessThanOrEqual(width);
        }
        expect(scene.tiles.filter((t) => t.group === "b" && t.row === 0).every((t) => t.band === "metal")).toBe(true);
    }
});

test("the cup keeps its grams and the rest lands inside the picture", () => {
    const { block, carved } = cupScenes(463, 28, 640, 330);
    expect(block).toHaveLength(463);
    expect(carved.filter((t) => t.band === "metal")).toHaveLength(28);
    for (const t of carved) {
        expect(t.y).toBeGreaterThanOrEqual(0);
        expect(t.x + t.size).toBeLessThanOrEqual(640);
    }
});
