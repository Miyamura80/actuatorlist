import "./happydom";
import { expect, spyOn, test } from "bun:test";
import { act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { Root } from "react-dom/client";
import { ACTUATORS } from "../src/lib/data";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";
import { mountApp } from "../src/startup";

// Everything that takes up room: elements, classes, inline sizes and text.
// Generated ids and the 3D button laid over a poster do not.
function layout(root: Element): string {
    const copy = root.cloneNode(true) as Element;
    copy.querySelectorAll('link[rel="preload"], .x3-wake').forEach((el) => el.remove());
    return [...copy.querySelectorAll("*")]
        .map((el) => {
            const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("");
            const style = (el.getAttribute("style") ?? "").replace(/\s|;$/g, "");
            return `${el.tagName}.${el.getAttribute("class") ?? ""}[${style}] ${own}`;
        })
        .join("\n");
}

// The server sends the built page with the catalog record below it. If React's
// first commit drew anything else, such as a loading state, the record would
// jump. One act() without awaiting shows that first commit.
test("mounting an actuator page keeps the layout the server sent, for every part", async () => {
    const errors = spyOn(console, "error");
    // happy-dom loads no images and calls each one failed; a browser is still loading them.
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "complete");
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, value: false });
    try {
        for (const { id } of ACTUATORS) {
            (window as unknown as { happyDOM: { setURL: (url: string) => void } }).happyDOM.setURL(`http://localhost:1/actuators/${id}`);
            const container = document.createElement("div");
            container.innerHTML = renderToString(<ActuatorPage id={id} />);
            document.body.append(container);
            const sent = layout(container);
            expect(sent).toContain("part-top");
            let mounted: Root | undefined;
            act(() => {
                mounted = mountApp(container);
            });
            expect(layout(container), id).toBe(sent);
            await act(async () => mounted?.unmount());
            container.remove();
        }
        expect(errors).not.toHaveBeenCalled();
    } finally {
        errors.mockRestore();
        if (complete) Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
    }
}, 60000);
