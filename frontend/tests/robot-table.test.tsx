// The table view of /robots: ?view=table, sorting, and rows that open.
import "./happydom";
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { RobotShowcase } from "../src/components/RobotShowcase";
import { navigate } from "../src/lib/router";
import { ROBOTS } from "../src/lib/robots";

afterEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/robots");
});

const open = (url: string) => {
    window.history.replaceState({}, "", url);
    return render(<RobotShowcase />);
};
const rows = (c: HTMLElement) => [...c.querySelectorAll("tbody tr[id]")].map((r) => r.id.replace("robot-", ""));
const heads = (c: HTMLElement) => [...c.querySelectorAll("thead th")].map((h) => h.firstChild?.textContent ?? "");

describe("robots table", () => {
    test("cards come first; the switch swaps in the table and keeps the filter", () => {
        const { container, getByRole } = open("/robots?kind=quadruped");
        expect(container.querySelector(".rt-table")).toBeNull();
        fireEvent.click(getByRole("button", { name: "Table" }));
        expect(window.location.search).toBe("?kind=quadruped&view=table");
        expect(container.querySelector(".robot-card")).toBeNull();
        expect(rows(container)).toEqual(ROBOTS.filter((r) => r.kind === "quadruped").map((r) => r.id));
        fireEvent.click(getByRole("button", { name: "Cards" }));
        expect(window.location.search).toBe("?kind=quadruped");
        expect(container.querySelector(".robot-card")).not.toBeNull();
    });

    test("lists every robot, and drops columns with no figure for the type shown", () => {
        const all = open("/robots?view=table").container;
        expect(rows(all)).toEqual(ROBOTS.map((r) => r.id));
        for (const h of ["Height", "Reach", "Top speed"]) expect(heads(all).join("|")).toContain(h);
        cleanup();
        const arms = open("/robots?view=table&kind=robot_arm").container;
        expect(heads(arms).join("|")).not.toContain("Top speed");
        cleanup();
        const dogs = open("/robots?view=table&kind=quadruped").container;
        expect(heads(dogs).join("|")).toContain("Top speed");
        expect(heads(dogs).join("|")).not.toContain("Height");
    });

    test("sorts cheapest first, then dearest, then back, with unpublished prices last", () => {
        const { container } = open("/robots?view=table");
        const table = within(container.querySelector("table") as HTMLElement);
        const click = () => fireEvent.click(table.getByRole("button", { name: /^Price/ }));
        const prices = () => rows(container).map((id) => ROBOTS.find((r) => r.id === id)?.price_usd ?? null);
        const known = ROBOTS.flatMap((r) => (r.price_usd == null ? [] : [r.price_usd])).sort((a, b) => a - b);
        const blanks = ROBOTS.filter((r) => r.price_usd == null).map(() => null);
        click();
        expect(prices()).toEqual([...known, ...blanks]);
        expect(container.querySelector("th[aria-sort]")?.getAttribute("aria-sort")).toBe("ascending");
        click();
        expect(prices()).toEqual([...known.toReversed(), ...blanks]);
        click();
        expect(rows(container)).toEqual(ROBOTS.map((r) => r.id));
    });

    test("a row opens its motors, and a catalog motor opens the side panel", () => {
        const { container, getByRole } = open("/robots?view=table&kind=robot_arm");
        const button = container.querySelector("#robot-i2rt-yam button") as HTMLElement;
        fireEvent.click(button);
        expect(button.getAttribute("aria-expanded")).toBe("true");
        fireEvent.click(container.querySelector('.rt-more .motor-name[data-catalog="true"]') as Element);
        expect(getByRole("dialog")).toBeTruthy();
        fireEvent.click(button);
        expect(container.querySelector(".rt-more")).toBeNull();
    });

    test("figures show as levels until Numbers is chosen", () => {
        const { container, getByRole } = open("/robots?view=table");
        expect(container.querySelectorAll("td .tier").length).toBeGreaterThan(0);
        fireEvent.click(getByRole("button", { name: "Numbers" }));
        expect(container.querySelector(".tier")).toBeNull();
        expect(container.querySelector("#robot-i2rt-yam")?.textContent).toContain("$2,999");
    });

    test("a robot link in the side panel closes it", () => {
        const { container, getByRole, queryByRole } = open("/robots?view=table&kind=robot_arm");
        fireEvent.click(container.querySelector("#robot-i2rt-yam button") as Element);
        fireEvent.click(container.querySelector('.rt-more .motor-name[data-catalog="true"]') as Element);
        expect(getByRole("dialog")).toBeTruthy();
        act(() => navigate("/robots#i2rt-yam-pro"));
        expect(queryByRole("dialog")).toBeNull();
    });

    test("switching view keeps the linked robot", () => {
        const { getByRole } = open("/robots#i2rt-yam");
        fireEvent.click(getByRole("button", { name: "Table" }));
        expect(window.location.search + window.location.hash).toBe("?view=table#i2rt-yam");
    });

    test("payload ratios say what the payload covers", () => {
        const { container } = open("/robots?view=table&kind=humanoid");
        const col = heads(container).findIndex((h) => h.startsWith("Payload ÷"));
        expect(container.querySelector("#robot-1x-neo")?.children[col]?.textContent).toBe("0.83whole body");
    });

    test("a link to a robot lights its row", () => {
        const { container } = open("/robots?view=table#i2rt-yam");
        expect(container.querySelector("#robot-i2rt-yam")?.getAttribute("data-hot")).toBe("true");
    });
});
