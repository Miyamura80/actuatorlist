import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { sdkLeaderboard } from "../../src/sdk";
import { SdkHighlight } from "../src/components/highlights/SdkHighlight";
import { Sdk } from "../src/pages/sdk/Sdk";

const setURL = (path: string) =>
    (window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`http://localhost${path}`);

afterEach(cleanup);

const top = sdkLeaderboard().slice(0, 10);
const barsOf = (c: HTMLElement) => [...c.querySelectorAll<SVGGElement>(".bar-g")];
const text = (el: Element, sel: string) => el.querySelector(sel)?.textContent;

test("the order and scores are the /sdk leaderboard's, as bars like the other highlights", () => {
    // Opening the tenth brand makes the page show ranks 1 to 10.
    setURL(`/sdk#brand=${top[9]?.brand.id}`);
    const page = render(<Sdk />).container;
    const onPage = [...page.querySelectorAll(".sdk-board .sdk-row")].map((r) => [text(r, ".sdk-name-text"), text(r, ".sdk-score")]);
    expect(onPage).toHaveLength(10);
    const bars = barsOf(render(<SdkHighlight />).container);
    expect(bars.map((b, i) => [b.getAttribute("aria-label")?.split(":")[0], text(b, ".bar-val"), i])).toEqual(onPage.map((r, i) => [...r, i]));
    const heights = bars.map((b) => Number(b.querySelector(".bar")?.getAttribute("height")));
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(bars.every((b) => b.querySelector("foreignObject"))).toBe(true);
});

test("the heading leads to /sdk", () => {
    const { container: c, getByRole } = render(<SdkHighlight />);
    expect(getByRole("heading", { level: 3 }).textContent).toBe("Best SDKs");
    expect(c.querySelector("a.hi-head")?.getAttribute("href")).toBe("/sdk");
    expect(c.textContent).not.toContain(String.fromCharCode(0x2014));
});

test("each bar opens its maker on /sdk by click and by keyboard", () => {
    for (const open of [fireEvent.click, (b: Element) => fireEvent.keyDown(b, { key: "Enter" })]) {
        setURL("/");
        const bar = barsOf(render(<SdkHighlight />).container)[6] as SVGGElement;
        expect(bar.getAttribute("tabindex")).toBe("0");
        open(bar);
        expect(window.location.pathname + window.location.hash).toBe(`/sdk#brand=${top[6]?.brand.id}`);
        cleanup();
        const page = render(<Sdk />).container;
        expect(page.querySelector(".sdk-entry.is-open")?.getAttribute("data-brand")).toBe(top[6]?.brand.id ?? "missing");
        cleanup();
    }
});

test("low confidence scores are hollow, and every bar says how much evidence it has", () => {
    const bars = barsOf(render(<SdkHighlight />).container);
    const low = top.map((s) => s.confidence === "low");
    expect(low).toContain(true);
    expect(bars.map((b) => b.querySelector(".is-hollow") !== null)).toEqual(low);
    for (const [i, s] of top.entries()) {
        const detail = `${s.confidence} confidence, ${s.score.evidenceCount} evidence items`;
        expect(bars[i]?.getAttribute("aria-label")).toEndWith(detail);
        expect(text(bars[i] as Element, "title")).toEndWith(detail);
    }
});
