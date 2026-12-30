import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { type BrandSummary, sdkLeaderboard } from "../../src/sdk";
import { SdkHighlight } from "../src/components/highlights/SdkHighlight";
import { Sdk } from "../src/pages/sdk/Sdk";

const setURL = (path: string) =>
    (window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`http://localhost${path}`);

afterEach(cleanup);

const top = sdkLeaderboard().slice(0, 10);
const rowsOf = (c: HTMLElement) => [...c.querySelectorAll<HTMLAnchorElement>("a.hi-sdk-row")];
const text = (el: Element, sel: string) => el.querySelector(sel)?.textContent;

test("the order, scores and bar lengths are the /sdk leaderboard's", () => {
    // Opening the tenth brand makes the page show ranks 1 to 10.
    setURL(`/sdk#brand=${top[9]?.brand.id}`);
    const page = render(<Sdk />).container;
    const onPage = [...page.querySelectorAll(".sdk-board .sdk-row")].map((r) => [
        text(r, ".sdk-rank"), text(r, ".sdk-name-text"), text(r, ".sdk-score"),
        r.querySelector<HTMLElement>(".sdk-bar span")?.style.width,
    ]);
    expect(onPage).toHaveLength(10);
    const home = render(<SdkHighlight />).container;
    expect(rowsOf(home).map((r) => [
        text(r, ".hi-sdk-rank"), text(r, ".hi-sdk-name"), text(r, ".hi-sdk-score"),
        r.querySelector<HTMLElement>(".hi-sdk-bar")?.style.width,
    ])).toEqual(onPage);
});

test("the heading leads to /sdk", () => {
    const { container: c, getByRole } = render(<SdkHighlight />);
    expect(getByRole("heading", { level: 3 }).textContent).toBe("Best SDKs");
    expect(c.querySelector("a.hi-head")?.getAttribute("href")).toBe("/sdk");
    expect(c.textContent).not.toContain(String.fromCharCode(0x2014));
});

test("each maker is a keyboard-reachable link that opens it on /sdk", () => {
    const { container } = render(<SdkHighlight />);
    const hrefs = rowsOf(container).map((r) => {
        r.focus();
        expect(document.activeElement).toBe(r);
        return r.getAttribute("href") ?? "";
    });
    expect(hrefs).toEqual(top.map((s) => `/sdk#brand=${s.brand.id}`));
    cleanup();
    setURL(hrefs[6] ?? "");
    const page = render(<Sdk />).container;
    expect(page.querySelector(".sdk-entry.is-open")?.getAttribute("data-brand")).toBe(top[6]?.brand.id ?? "missing");
});

test("low confidence scores are hollow, and every row says how much evidence it has", () => {
    const { container } = render(<SdkHighlight />);
    const rows = rowsOf(container);
    const ids = (keep: (s: BrandSummary, i: number) => boolean) => top.filter(keep).map((s) => s.brand.id);
    const low = ids((s) => s.confidence === "low");
    expect(low.length).toBeGreaterThan(0);
    expect(ids((_, i) => rows[i]?.querySelector(".is-low") !== null)).toEqual(low);
    for (const [i, s] of top.entries()) {
        const detail = `${s.confidence} confidence, ${s.score.evidenceCount} evidence items`;
        expect(text(rows[i] as Element, ".hi-sdk-tip")).toBe(detail);
        expect(rows[i]?.getAttribute("aria-label")).toEndWith(detail);
    }
});
