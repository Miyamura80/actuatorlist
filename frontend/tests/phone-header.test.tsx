import "./happydom";
import { expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { publicHeader } from "../../src/public-navigation";
import { PublicHeader } from "../src/components/PublicHeader";

type HappyWindow = { happyDOM: { setViewport: (v: { width: number; height: number }) => void } };

// Happy DOM has no layout engine, so this pins the rules that keep the phone
// header on one row; it cannot measure the row itself.
test("phone header is one grid row and sheds the beta badge, then the licence text", async () => {
    const style = document.createElement("style");
    style.textContent = await Bun.file(`${import.meta.dir}/../../src/public-navigation.css`).text();
    document.head.append(style);
    const host = document.createElement("div");
    document.body.append(host);
    const happy = (window as unknown as HappyWindow).happyDOM;
    try {
        for (const html of [renderToString(<PublicHeader path="/" />), publicHeader("/faq")]) {
            const css = (selector: string) => getComputedStyle(host.querySelector(selector)!);
            for (const [width, beta, licence] of [[320, false, false], [360, false, true], [390, false, true], [412, true, true], [860, true, true]] as const) {
                happy.setViewport({ width, height: 844 });
                host.innerHTML = html; // Happy DOM caches styles across viewport changes.
                expect(css(".site-header").display).toBe("grid");
                expect(css(".site-stage").display !== "none").toBe(beta);
                expect(css(".open-source-link").fontSize !== "0px").toBe(licence);
                expect(css(".open-source-link").minHeight).toBe("44px");
                expect(css(".site-menu > summary").width).toBe("44px");
            }
            // The licence text is hidden by size only, so it still names the link.
            expect(host.querySelector(".open-source-link")!.textContent).toBe("MIT");
            happy.setViewport({ width: 1280, height: 844 });
            host.innerHTML = html;
            expect(css(".site-header").display).toBe("flex");
        }
    } finally {
        style.remove();
        host.remove();
        happy.setViewport({ width: 1024, height: 768 });
    }
});
