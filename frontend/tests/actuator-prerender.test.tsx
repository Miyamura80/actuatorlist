import "./happydom";
import { expect, spyOn, test } from "bun:test";
import { renderToString } from "react-dom/server";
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
// jump. The observer runs right after that first commit, before any effect or
// lazy part can finish the page.
function firstCommit(container: Element): Promise<string> {
    return new Promise((resolve) => {
        const observer = new MutationObserver(() => {
            observer.disconnect();
            resolve(layout(container));
        });
        observer.observe(container, { childList: true });
    });
}

test("mounting an actuator page keeps the layout the server sent, for every part", async () => {
    const errors = spyOn(console, "error");
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const act = env.IS_REACT_ACT_ENVIRONMENT;
    env.IS_REACT_ACT_ENVIRONMENT = false;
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
            const drawn = firstCommit(container);
            const mounted = await mountApp(container);
            expect(await drawn, id).toBe(sent);
            mounted.unmount();
            container.remove();
        }
        // A request another test file left open may be refused meanwhile, and
        // happy-dom logs that here. Anything else is this page's.
        const own = errors.mock.calls.filter(([e]) => (e as { code?: string } | undefined)?.code !== "ECONNREFUSED");
        expect(own).toEqual([]);
    } finally {
        errors.mockRestore();
        env.IS_REACT_ACT_ENVIRONMENT = act;
        if (complete) Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
    }
}, 60000);
