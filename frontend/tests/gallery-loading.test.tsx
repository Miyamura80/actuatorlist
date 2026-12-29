import "./happydom";
import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ActuatorThumb } from "../src/components/ActuatorThumb";
import { ACTUATORS } from "../src/lib/data";

afterEach(cleanup);

test("failed product photos still render the accessible schematic", () => {
    const actuator = ACTUATORS.find(a => a.image_url)!;
    const { container } = render(<ActuatorThumb actuator={actuator} />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(`${actuator.name} render`);
});

test("absent product photos render the accessible schematic on a fresh mount", () => {
    const actuator = ACTUATORS.find(a => a.image_url)!;
    const { container } = render(<ActuatorThumb actuator={{...actuator, image_url: null}} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(`${actuator.name} render`);
});
