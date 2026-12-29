import "./happydom";
import { afterEach, expect, spyOn, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { DetailPanel } from "../src/components/DetailPanel";
import { ACTUATORS } from "../src/lib/data";
import { ActuatorsPage } from "../src/pages/actuators/ActuatorsPage";

afterEach(cleanup);

test("every part in the table is an anchor to its encoded product path", () => {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL("https://actuatorlist.com/actuators");
    const { container } = render(<ActuatorsPage />);
    const links = [...container.querySelectorAll("tr[data-id] .ac-part a")];
    expect(links).toHaveLength(ACTUATORS.length);
    for (const a of ACTUATORS) {
        const link = links.find((l) => l.getAttribute("href") === `/actuators/${encodeURIComponent(a.id)}`);
        expect(link?.textContent).toContain(a.name);
    }
    // A modified click is left to the browser, so new tabs still work.
    expect(fireEvent.click(links[0], { metaKey: true })).toBe(true);
    expect(container.querySelector(".drawer")).toBeNull();
    expect(fireEvent.click(links[0])).toBe(false);
    expect(container.querySelector(".drawer a.cta-primary, .drawer .drawer-links a")).not.toBeNull();
});

test("drawer copies the dedicated canonical product path instead of list selection", async () => {
    (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL("https://actuatorlist.com/all?sel=old#filters");
    const copy = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    try {
        for (const a of [ACTUATORS[0], { ...ACTUATORS[0], id: "motor /?#" }]) {
            const { getByLabelText, unmount } = render(<DetailPanel actuator={a} onClose={() => {}} raw={false} onRaw={() => {}} />);
            fireEvent.click(getByLabelText(`Copy link to ${a.name}`));
            await waitFor(() => expect(copy).toHaveBeenLastCalledWith(`https://actuatorlist.com/actuators/${encodeURIComponent(a.id)}`));
            unmount();
        }
    } finally {
        copy.mockRestore();
    }
});

test("the drawer shows the part's photo, or its schematic when there is none", () => {
    const pictured = ACTUATORS.find((a) => a.image_url)!;
    const { container, rerender } = render(<DetailPanel actuator={pictured} onClose={() => {}} raw={false} onRaw={() => {}} />);
    expect(container.querySelector(".drawer-photo img")?.getAttribute("src")).toBe(pictured.image_url);
    fireEvent.error(container.querySelector(".drawer-photo img")!);
    expect(container.querySelector(".drawer-photo svg")).not.toBeNull();
    const other = ACTUATORS.find((a) => a.image_url && a.id !== pictured.id)!;
    rerender(<DetailPanel actuator={other} onClose={() => {}} raw={false} onRaw={() => {}} />);
    expect(container.querySelector(".drawer-photo img")?.getAttribute("src")).toBe(other.image_url);
    rerender(<DetailPanel actuator={{ ...other, image_url: null }} onClose={() => {}} raw={false} onRaw={() => {}} />);
    expect(container.querySelector(".drawer-photo svg")).not.toBeNull();
});

test("the drawer shows icon levels, uncovers a figure on tap, and switches to numbers", () => {
    const a = { ...ACTUATORS[0], price_usd: 399, peak_current_a: null };
    const raws: boolean[] = [];
    const panel = (raw: boolean) => <DetailPanel actuator={a} onClose={() => {}} raw={raw} onRaw={(r) => raws.push(r)} />;
    const { container, getByRole, rerender } = render(panel(false));
    const swap = getByRole("button", { name: "$399" });
    expect(swap.querySelector(".tier")?.getAttribute("data-n")).toBe("3");
    expect(swap.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(swap);
    expect(swap.getAttribute("aria-pressed")).toBe("true");
    // An unpublished figure stays a dash.
    const current = [...container.querySelectorAll(".spec")].find((s) => s.querySelector("dt")?.textContent === "Peak current");
    expect(current?.querySelector(".tier")).toBeNull();
    fireEvent.click(getByRole("button", { name: "Numbers" }));
    expect(raws).toEqual([true]);
    rerender(panel(true));
    expect(container.querySelector(".tier")).toBeNull();
    expect(container.querySelector(".drawer-headline")?.textContent).toContain("$399");
});
