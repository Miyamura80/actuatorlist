import "./happydom";
import { expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { publicHeader } from "../../src/public-navigation";
import { PublicHeader } from "../src/components/PublicHeader";

type HappyWindow = { happyDOM: { setViewport: (v: { width: number; height: number }) => void } };

// Happy DOM has no layout engine, so this pins the rules that keep the phone
// header on one row; it cannot measure the row itself. It also skips container
// queries, so they are read as media queries here and each width below is the
// header's own content width, which page padding makes narrower than the screen.
test("phone header is one grid row and sheds items as the header itself narrows", async () => {
    const source = await Bun.file(`${import.meta.dir}/../../src/public-navigation.css`).text();
    expect(source).toContain("container: site-header / inline-size");
    const style = document.createElement("style");
    style.textContent = source.replace(/@container site-header \(width < (\d+)px\)/g, (_, px) => `@media (max-width: ${Number(px) - 1}px)`);
    expect(style.textContent).not.toContain("@container site-header");
    document.head.append(style);
    const host = document.createElement("div");
    document.body.append(host);
    const happy = (window as unknown as HappyWindow).happyDOM;
    const steps = [
        { width: 272, logo: false, licence: false, beta: false },
        { width: 304, logo: true, licence: false, beta: false },
        { width: 319, logo: true, licence: false, beta: false },
        { width: 351, logo: true, licence: true, beta: false },
        { width: 388, logo: true, licence: true, beta: true },
        { width: 836, logo: true, licence: true, beta: true },
    ];
    try {
        for (const html of [renderToString(<PublicHeader path="/" />), publicHeader("/faq")]) {
            const css = (selector: string) => getComputedStyle(host.querySelector(selector)!);
            for (const { width, logo, licence, beta } of steps) {
                happy.setViewport({ width, height: 844 });
                host.innerHTML = html; // Happy DOM caches styles across viewport changes.
                expect(css(".site-header").display).toBe("grid");
                expect(css(".site-stage").display !== "none").toBe(beta);
                expect(css(".open-source-link").fontSize !== "0px").toBe(licence);
                expect(css(".open-source-link").minHeight).toBe("44px");
                expect(css(".site-menu > summary").width).toBe("44px");
                // Server-rendered headers have no logo mark.
                if (host.querySelector(".site-brand > svg")) expect(css(".site-brand > svg").display !== "none").toBe(logo);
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
