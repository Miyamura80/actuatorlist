import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { isRankable } from "../../src/catalog/evidence";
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

test("ranking previews follow the active bar and return to the leader on exit", () => {
    const selected: string[] = [];
    const { container } = render(
        <HighlightCards actuators={ACTUATORS} onSelect={(id) => selected.push(id)} />,
    );
    const reading = container.querySelector(".hi-reading")!;
    const leader = reading.textContent;
    const second = container.querySelectorAll(".hi-card .bar-g")[1]!;
    const model = second.querySelector("title")!.textContent!;
    const value = second.querySelector(".bar-val")!.textContent!;

    fireEvent.mouseOver(second);
    expect(reading.textContent).toContain(model);
    expect(reading.textContent).toContain(value);
    fireEvent.mouseOut(second);
    expect(reading.textContent).toBe(leader);

    fireEvent.focus(second);
    expect(reading.textContent).toContain(model);
    expect(selected).toHaveLength(0);
    fireEvent.keyDown(second, { key: "Enter" });
    expect(selected).toHaveLength(1);
    expect(ACTUATORS.find((a) => a.id === selected[0])?.name).toBe(model);
    fireEvent.blur(second);
    expect(reading.textContent).toBe(leader);
});
