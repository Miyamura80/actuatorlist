// The robot side panel on /robots: opened from a row, a card or a link, and
// swapped for a motor's panel and back.
import "./happydom";
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { CommandPalette } from "../src/components/CommandPalette";
import { RobotShowcase } from "../src/components/RobotShowcase";
import { OPEN_PALETTE_EVENT } from "../src/lib/command-palette";
import { navigate } from "../src/lib/router";
import { ROBOTS } from "../src/lib/robots";

afterEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/robots");
});

const open = (url: string) => {
    window.history.replaceState({}, "", url);
    const view = render(<RobotShowcase />);
    const link = (id: string) => view.container.querySelector(`#robot-${id} [data-panel-link]`) as HTMLAnchorElement;
    const dialog = () => view.queryByRole("dialog");
    return { ...view, link, dialog, panel: () => within(view.getByRole("dialog")) };
};
const YAM = "i2rt-yam";
const motorIn = (dialog: HTMLElement | null) => dialog?.querySelector('.motor-name[data-catalog="true"]') as HTMLAnchorElement;

describe("robot side panel", () => {
    for (const view of ["table", "cards"])
        test(`a click in the ${view} opens it, and every way out closes it`, () => {
            const { container, link, dialog, getByRole } = open(`/robots?view=${view}&kind=robot_arm`);
            const row = container.querySelector(`#robot-${YAM}`) as HTMLElement;
            const outs: (() => void)[] = [
                () => fireEvent.click(getByRole("button", { name: "Close" })),
                () => fireEvent.click(container.querySelector(".drawer-scrim") as Element),
                () => fireEvent.keyDown(document, { key: "Escape" }),
            ];
            // The name, then anywhere else on the row or card.
            for (const from of [link(YAM), row]) {
                for (const out of outs) {
                    link(YAM).focus();
                    fireEvent.click(from);
                    expect(dialog()?.getAttribute("aria-label")).toBe("YAM details");
                    expect(new URLSearchParams(window.location.search).get("sel")).toBe(YAM);
                    expect(document.activeElement?.getAttribute("aria-label")).toBe("Close");
                    out();
                    expect(dialog()).toBeNull();
                    expect(window.location.search).toBe(`?view=${view}&kind=robot_arm`);
                    expect(document.activeElement).toBe(link(YAM));
                }
            }
        });

    test("a modified click follows the link, which opens the panel by itself", () => {
        const { link, dialog } = open("/robots");
        let followed = false;
        window.addEventListener("click", (e) => {
            followed = !e.defaultPrevented;
            e.preventDefault();
        }, { once: true });
        fireEvent.click(link(YAM), { ctrlKey: true });
        expect(followed).toBe(true);
        expect(dialog()).toBeNull();
        const href = link(YAM).getAttribute("href") as string;
        cleanup();
        expect(open(href).dialog()?.getAttribute("aria-label")).toBe("YAM details");
    });

    test("a row's own controls do not open it", () => {
        const { container, dialog } = open("/robots");
        fireEvent.click(container.querySelector(`#robot-${YAM} .tier-swap`) as Element);
        expect(dialog()).toBeNull();
    });

    test("everything known about each robot can be reached in it", () => {
        for (const r of ROBOTS) {
            const { dialog } = open(`/robots?sel=${r.id}`);
            const el = dialog() as HTMLElement;
            const text = el.textContent ?? "";
            for (const s of [r.name, r.brand, r.summary, r.lead_time, r.runtime_note, r.notes]) if (s) expect(text).toContain(s);
            expect(el.querySelectorAll(".motor-row")).toHaveLength(r.joints.length);
            const hrefs = [...el.querySelectorAll("a")].map((a) => a.getAttribute("href"));
            for (const url of [r.product_url, ...r.sources]) if (url) expect(hrefs).toContain(url);
            expect(el.querySelector(".robot-thumb")?.children.length).toBe(1);
            cleanup();
        }
    });

    test("a photo's credit links its author and licence", () => {
        const { dialog } = open("/robots?sel=unitree-go1");
        const credit = dialog()?.querySelector(".photo-credit");
        expect(credit?.textContent).toBe("Photo: DGtal · CC BY 3.0, cropped");
        expect([...(credit?.querySelectorAll("a") ?? [])].map((x) => new URL((x as HTMLAnchorElement).href).host))
            .toEqual(["commons.wikimedia.org", "creativecommons.org"]);
        cleanup();
        expect(open(`/robots?sel=${YAM}`).dialog()?.querySelector(".photo-credit")).toBeNull();
    });

    test("figures show as levels until Numbers is chosen", () => {
        const { panel, dialog } = open(`/robots?sel=${YAM}`);
        expect(dialog()?.querySelectorAll(".drawer-headline .tier")).toHaveLength(4);
        fireEvent.click(panel().getByRole("button", { name: "Numbers" }));
        expect(dialog()?.querySelector(".tier")).toBeNull();
        expect(dialog()?.querySelector(".drawer-headline")?.textContent).toContain("$2,999");
    });

    test("a motor takes the panel's place, and Back returns to it on the robot", () => {
        const { link, dialog, panel, getAllByRole } = open("/robots");
        link(YAM).focus();
        fireEvent.click(link(YAM));
        const href = motorIn(dialog()).getAttribute("href");
        fireEvent.click(motorIn(dialog()));
        expect(getAllByRole("dialog")).toHaveLength(1);
        expect(dialog()?.getAttribute("aria-label")).not.toBe("YAM details");
        fireEvent.click(panel().getByRole("button", { name: "Back to YAM" }));
        expect(getAllByRole("dialog")).toHaveLength(1);
        expect(dialog()?.getAttribute("aria-label")).toBe("YAM details");
        expect(document.activeElement?.getAttribute("href")).toBe(href);
        // Closing the motor's panel closes the lot.
        fireEvent.click(motorIn(dialog()));
        fireEvent.keyDown(document, { key: "Escape" });
        expect(dialog()).toBeNull();
        expect(window.location.search).toBe("");
        expect(document.activeElement).toBe(link(YAM));
    });

    test("Tab stays in the panel at both ends", () => {
        const { dialog, panel } = open(`/robots?sel=${YAM}`);
        const first = panel().getByRole("button", { name: "Copy link to YAM" });
        const last = [...(dialog()?.querySelectorAll("summary") ?? [])].at(-1) as HTMLElement;
        first.focus();
        fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
        expect(document.activeElement).toBe(last);
        fireEvent.keyDown(last, { key: "Tab" });
        expect(document.activeElement).toBe(first);
    });

    test("an Escape that search has taken leaves the panel open", () => {
        const { dialog } = open(`/robots?sel=${YAM}`);
        const taken = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
        taken.preventDefault();
        act(() => void document.dispatchEvent(taken));
        expect(dialog()).not.toBeNull();
        fireEvent.keyDown(document, { key: "Escape" });
        expect(dialog()).toBeNull();
    });

    test("search opened over the panel keeps Tab to itself", async () => {
        window.history.replaceState({}, "", `/robots?sel=${YAM}`);
        const { getByLabelText, getByRole, findByText } = render(<><RobotShowcase /><CommandPalette /></>);
        act(() => void window.dispatchEvent(new Event(OPEN_PALETTE_EVENT)));
        const input = getByLabelText("Search query");
        // The list loads when search opens.
        await findByText(/^\d+ results$/);
        input.focus();
        fireEvent.keyDown(input, { key: "Tab", shiftKey: true });
        const last = document.activeElement as HTMLElement;
        expect(last).not.toBe(input);
        expect(getByRole("dialog", { name: "Search actuators and robots" }).contains(last)).toBe(true);
        fireEvent.keyDown(last, { key: "Tab" });
        expect(document.activeElement).toBe(input);
    });

    test("a robot under Used in opens in the motor panel's place", () => {
        const { dialog, panel } = open(`/robots?sel=${YAM}`);
        fireEvent.click(motorIn(dialog()));
        const other = [...(dialog()?.querySelectorAll(".drawer-used-in a") ?? [])].find((a) => a.textContent !== "YAM") as HTMLElement;
        const name = other.textContent;
        fireEvent.click(other);
        expect(panel().getByRole("heading", { level: 2 }).textContent).toBe(name);
    });

    test("a jump to another robot closes it; an unknown robot opens nothing", () => {
        const { dialog } = open(`/robots?sel=${YAM}`);
        act(() => navigate("/robots#i2rt-yam-pro"));
        expect(dialog()).toBeNull();
        cleanup();
        expect(open("/robots?sel=nope&motor=nope").dialog()).toBeNull();
    });
});
