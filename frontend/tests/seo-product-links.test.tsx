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
            const { getByLabelText, unmount } = render(<DetailPanel actuator={a} onClose={() => {}} />);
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
    const { container, rerender } = render(<DetailPanel actuator={pictured} onClose={() => {}} />);
    expect(container.querySelector(".drawer-photo img")?.getAttribute("src")).toBe(pictured.image_url);
    fireEvent.error(container.querySelector(".drawer-photo img")!);
    expect(container.querySelector(".drawer-photo svg")).not.toBeNull();
    const other = ACTUATORS.find((a) => a.image_url && a.id !== pictured.id)!;
    rerender(<DetailPanel actuator={other} onClose={() => {}} />);
    expect(container.querySelector(".drawer-photo img")?.getAttribute("src")).toBe(other.image_url);
    rerender(<DetailPanel actuator={{ ...other, image_url: null }} onClose={() => {}} />);
    expect(container.querySelector(".drawer-photo svg")).not.toBeNull();
});
