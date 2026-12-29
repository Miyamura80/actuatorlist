import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { InfoTip } from "../src/components/ui/InfoTip";

afterEach(cleanup);

function setup() {
    const view = render(<InfoTip label="About sizes">Different years.</InfoTip>);
    const button = view.getByRole("button", { name: "About sizes" });
    const pop = view.container.querySelector(".info-tip-pop") as HTMLElement;
    return { root: view.container.querySelector(".info-tip") as HTMLElement, button, pop };
}

const tap = (button: HTMLElement) => {
    fireEvent.pointerDown(button, { pointerType: "touch" });
    fireEvent.focus(button);
    fireEvent.click(button);
};

test("the text is closed at first but always describes the button", () => {
    const { button, pop } = setup();
    expect(pop.hidden).toBe(true);
    const text = document.getElementById(button.getAttribute("aria-describedby") as string);
    expect(text?.textContent).toBe("Different years.");
});

test("hover opens it and leaving closes it", () => {
    const { root, pop } = setup();
    fireEvent.pointerEnter(root, { pointerType: "mouse" });
    expect(pop.hidden).toBe(false);
    fireEvent.pointerLeave(root, { pointerType: "mouse" });
    expect(pop.hidden).toBe(true);
});

test("keyboard focus opens it, Escape and blur close it", () => {
    const { button, pop } = setup();
    fireEvent.focus(button);
    expect(pop.hidden).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(pop.hidden).toBe(true);
    fireEvent.blur(button);
    fireEvent.focus(button);
    expect(pop.hidden).toBe(false);
    fireEvent.blur(button);
    expect(pop.hidden).toBe(true);
});

test("a mouse passing over a focused icon does not close it", () => {
    const { root, button, pop } = setup();
    fireEvent.focus(button);
    fireEvent.pointerEnter(root, { pointerType: "mouse" });
    fireEvent.pointerLeave(root, { pointerType: "mouse" });
    expect(pop.hidden).toBe(false);
});

test("arrow keys on the icon scroll text taller than the popup, and only then", () => {
    const { button, pop } = setup();
    const text = pop.querySelector(".info-tip-text") as HTMLElement;
    const size = (full: number) => {
        Object.defineProperty(text, "clientHeight", { configurable: true, value: 100 });
        Object.defineProperty(text, "scrollHeight", { configurable: true, value: full });
    };
    fireEvent.focus(button);
    size(100);
    // fireEvent returns false when the key was handled here, not by the page.
    expect(fireEvent.keyDown(button, { key: "ArrowDown" })).toBe(true);
    size(300);
    expect(fireEvent.keyDown(button, { key: "ArrowDown" })).toBe(false);
    expect(text.scrollTop).toBeGreaterThan(0);
    expect(fireEvent.keyDown(button, { key: "Tab" })).toBe(true);
    expect(pop.hidden).toBe(false);
});

test("pressing the text keeps it open, leaving the control closes it", () => {
    const { button, pop } = setup();
    const text = pop.querySelector(".info-tip-text") as HTMLElement;
    tap(button);
    fireEvent.blur(button, { relatedTarget: text });
    expect(pop.hidden).toBe(false);
    fireEvent.blur(text, { relatedTarget: null });
    expect(pop.hidden).toBe(true);
});

test("one tap opens it, and a second or an outside tap closes it", () => {
    const { button, pop } = setup();
    tap(button);
    expect(pop.hidden).toBe(false);
    tap(button);
    expect(pop.hidden).toBe(true);
    tap(button);
    fireEvent.pointerDown(document.body);
    expect(pop.hidden).toBe(true);
});
