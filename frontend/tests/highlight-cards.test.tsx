import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { isRankable } from "../../src/catalog/evidence";
import { BarChart } from "../src/components/BarChart";
import { HighlightCards } from "../src/components/HighlightCards";
import { ACTUATORS } from "../src/lib/data";

afterEach(cleanup);

test("highlight charts rank verified actuators only", () => {
    const excluded = ACTUATORS.filter((a) => !isRankable(a));
    expect(excluded.some((a) => !a.verified)).toBe(true);
    expect(excluded.some((a) => a.id === "nabtesco-rv-42n")).toBe(true);
    const { container } = render(<HighlightCards actuators={ACTUATORS} onSelect={() => {}} />);
    const text = container.textContent ?? "";
    for (const a of excluded) expect(text).not.toContain(a.name);
    expect(text).toContain(ACTUATORS.find((a) => isRankable(a) && a.torque_density_nm_per_kg != null)?.name ?? "?");
});

const draw = () => render(<HighlightCards actuators={ACTUATORS} onSelect={() => {}} />);
const flagText = (root: HTMLElement) => [...root.querySelectorAll(".bar-flag")].map((f) => f.textContent).join("");

test("every bar shows its maker's logo and no flag by default", () => {
    const { container, getAllByRole } = draw();
    const bars = container.querySelectorAll(".bar-g");
    expect(bars.length).toBe(40); // three actuator charts and the SDK chart
    for (const bar of bars) expect(bar.querySelectorAll("foreignObject .company-logo").length).toBe(1);
    expect(container.querySelectorAll(".bar-flag").length).toBe(0);
    // The maker is written out for screen readers and as the tooltip.
    const bar = getAllByRole("link", { name: "RobStride 04 by RobStride" })[0];
    expect(bar?.querySelector("title")?.textContent).toBe("RobStride 04 by RobStride");
});

test("bars use the shared logo: the maker's image, then its initials when it fails", () => {
    // Markup before any image has loaded: the real logo file.
    const html = renderToString(<HighlightCards actuators={ACTUATORS} onSelect={() => {}} />);
    expect(html).toContain('src="/logos/brands/robstride.png"');
    // DAMIAO's wordmark is unreadable at this size; TC Drive, ZeroErr
    // and Yahboom have no hosted logo. Everyone else starts with an image.
    const mono = [...html.matchAll(/company-logo-mono[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect([...new Set(mono)]).toEqual(["DM", "TD", "ZE", "YA"]);
    // happy-dom loads no images, so CompanyLogo sees each one as failed.
    const { container } = draw();
    const bar = container.querySelector('[aria-label="RobStride 04 by RobStride"]');
    expect(bar?.querySelector("img")).toBeNull();
    expect(bar?.querySelector(".company-logo-mono")?.textContent).toBe("RO");
});

test("a rebadged actuator is credited to the OEM that made it", () => {
    const rebadged = ACTUATORS.filter((a) => a.brand === "Waveshare (Feetech OEM)" && isRankable(a));
    expect(rebadged.length).toBeGreaterThan(0);
    const node = <HighlightCards actuators={rebadged} onSelect={() => {}} />;
    // The actuator charts only: the SDK chart below them ranks Waveshare itself.
    const html = renderToString(node).split("hi-linked")[0] ?? "";
    expect(html).toContain("/logos/brands/feetech.png");
    expect(html).not.toContain("/logos/brands/waveshare.png");
    const { container } = render(node);
    for (const bar of container.querySelectorAll(".hi-card:not(.hi-linked) .bar-g")) expect(bar.getAttribute("aria-label")).toEndWith(" by Feetech");
});

test("Show country, in a closed Advanced fold, adds flags beside the logos", () => {
    const { container, getByLabelText, getAllByRole } = draw();
    const fold = container.querySelector("details") as HTMLDetailsElement;
    expect(fold.open).toBe(false);
    // On the title row, not under the charts.
    expect(fold.parentElement?.querySelector("h2")?.textContent).toBe("Highlights");
    expect(fold.querySelector("summary")?.textContent).toContain("Advanced");
    const toggle = getByLabelText("Show country") as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    fireEvent.click(toggle);
    expect(container.querySelectorAll(".bar-flag").length).toBe(30);
    expect(flagText(container)).toContain("\u{1F1E8}\u{1F1F3}");
    expect(container.querySelectorAll(".bar-g .company-logo").length).toBe(40);
    expect(getAllByRole("link", { name: "RobStride 04 by RobStride, China" }).length).toBeGreaterThan(0);

    fireEvent.click(toggle);
    expect(container.querySelectorAll(".bar-flag").length).toBe(0);
});

test("other BarChart users keep the flag, the plain label and no logo", () => {
    const item = { id: "a", name: "RobStride 04", value: 1, display: "1", flag: "\u{1F1E8}\u{1F1F3}", color: "#fff" };
    const { container } = render(<BarChart items={[{ ...item, maker: "RobStride" }]} onSelect={() => {}} />);
    expect(container.querySelector(".company-logo")).toBeNull();
    expect(flagText(container)).toBe(item.flag);
    expect(container.querySelector(".bar-flag")?.getAttribute("y")).toBe("188");
    expect(container.querySelector(".bar-name")?.getAttribute("y")).toBe("198");
    expect(container.querySelector(".bar-g")?.getAttribute("aria-label")).toBe("RobStride 04");
    expect(container.querySelector("svg")?.getAttribute("role")).toBe("img");
});
