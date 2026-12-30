import "./happydom";
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { lazy } from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MAGNET_PRESS_LOOP, QDD_JOINT } from "../../src/supply-chain/scenes/demos";

// The WebGL halves are replaced with stubs that record their props, so these
// tests cover the wrappers' decisions (poster or live, motion, selection)
// without a GPU.
const explodeProps: Record<string, unknown>[] = [];
const loopProps: Record<string, unknown>[] = [];

mock.module("../src/three/scene/ExplodeCanvas", () => ({
    default: (props: Record<string, unknown> & { onSelect: (id: string | null) => void; onReady?: () => void }) => {
        explodeProps.push(props);
        return (
            <button type="button" data-testid="canvas-stub" onClick={() => props.onSelect("rotor")}>
                canvas
            </button>
        );
    },
}));
mock.module("../src/three/scene/ProcessLoopCanvas", () => ({
    default: (props: Record<string, unknown>) => {
        loopProps.push(props);
        return <div data-testid="loop-stub" />;
    },
}));

const { ExplodeScene, ProcessLoop } = await import("../src/three");
const { SceneFrame } = await import("../src/three/SceneFrame");
const { setWebGLSupport, scrollProgress, liveKey, claimLive } = await import("../src/three/support");

const realMatchMedia = window.matchMedia;
const realIO = globalThis.IntersectionObserver;

function reduceMotion(on: boolean) {
    window.matchMedia = ((query: string) => ({
        matches: on && query.includes("reduce"),
        media: query,
        addEventListener() {},
        removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
    explodeProps.length = 0;
    loopProps.length = 0;
    // No observer: every scene counts as on screen.
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = undefined;
    reduceMotion(false);
});

afterEach(() => {
    cleanup();
    setWebGLSupport(undefined);
    window.matchMedia = realMatchMedia;
    globalThis.IntersectionObserver = realIO;
});

test("without WebGL the scene shows its poster and parts still select", () => {
    setWebGLSupport(false);
    const picked: (string | null)[] = [];
    const view = render(<ExplodeScene {...QDD_JOINT} onSelectPart={(id) => picked.push(id)} />);
    const fig = view.container.querySelector("figure.x3") as HTMLElement;
    expect(fig.dataset.mode).toBe("poster");
    expect(view.container.querySelector("img.x3-poster")?.getAttribute("src")).toBe("/posters/qdd-joint.webp");
    // No slider and no wake button: nothing to drive without a renderer.
    expect(view.container.querySelector('input[type="range"]')).toBeNull();
    expect(view.container.querySelector(".x3-wake")).toBeNull();
    expect(explodeProps).toHaveLength(0);

    const stator = view.getByRole("button", { name: "Stator" });
    fireEvent.click(stator);
    expect(stator.getAttribute("aria-pressed")).toBe("true");
    expect(view.container.querySelector(".x3-readout")?.textContent).toBe("Stator");
    fireEvent.click(stator);
    expect(picked).toEqual(["stator", null]);
});

test("a missing poster falls back to a drawn placeholder", () => {
    setWebGLSupport(false);
    const view = render(<ExplodeScene {...QDD_JOINT} />);
    fireEvent.error(view.container.querySelector("img.x3-poster") as HTMLImageElement);
    expect(view.container.querySelector("svg.x3-poster-missing")?.getAttribute("aria-label")).toContain(QDD_JOINT.title);
});

test("with WebGL the scene goes live and canvas clicks reach onSelectPart", async () => {
    setWebGLSupport(true);
    const picked: (string | null)[] = [];
    const view = render(<ExplodeScene {...QDD_JOINT} onSelectPart={(id) => picked.push(id)} />);
    const stub = await view.findByTestId("canvas-stub");
    expect(view.container.querySelector("figure.x3")?.getAttribute("data-mode")).toBe("live");
    const last = explodeProps.at(-1);
    expect(last?.explode).toBe(1);
    expect(last?.instant).toBe(false);
    fireEvent.click(stub);
    expect(picked).toEqual(["rotor"]);
    expect(explodeProps.at(-1)?.selectedId).toBe("rotor");

    // happy-dom does not fire React's onChange for range inputs; dragging is
    // covered in the browser. Here: the slider mirrors the scene's explode.
    const slider = view.getByRole("slider", { name: "Explode" }) as HTMLInputElement;
    expect(slider.value).toBe("1");
    expect(slider.getAttribute("aria-valuetext")).toBe("100% exploded");
});

test("reduced motion renders the exploded end state without animating", async () => {
    setWebGLSupport(true);
    reduceMotion(true);
    const view = render(<ExplodeScene {...QDD_JOINT} drive="both" />);
    await view.findByTestId("canvas-stub");
    expect(view.container.querySelector("figure.x3")?.getAttribute("data-motion")).toBe("reduced");
    const last = explodeProps.at(-1);
    expect(last?.explode).toBe(1);
    expect(last?.instant).toBe(true);
});

test("reduced motion holds a loop on its poster frame until play is pressed", async () => {
    setWebGLSupport(true);
    reduceMotion(true);
    const view = render(<ProcessLoop loop={MAGNET_PRESS_LOOP} />);
    await view.findByTestId("loop-stub");
    expect(loopProps.at(-1)?.still).toBe(true);
    expect(loopProps.at(-1)?.playing).toBe(false);
    fireEvent.click(view.getByRole("button", { name: "Play" }));
    expect(loopProps.at(-1)?.still).toBe(false);
    expect(loopProps.at(-1)?.playing).toBe(true);
    expect(view.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Fill", "Align", "Press", "Eject"]);
});

test("a loop plays by default and pauses on request", async () => {
    setWebGLSupport(true);
    const view = render(<ProcessLoop loop={MAGNET_PRESS_LOOP} />);
    await view.findByTestId("loop-stub");
    expect(loopProps.at(-1)?.playing).toBe(true);
    fireEvent.click(view.getByRole("button", { name: "Pause" }));
    expect(loopProps.at(-1)?.playing).toBe(false);
});

test("only one scene on a page holds a WebGL context", async () => {
    setWebGLSupport(true);
    const view = render(
        <>
            <ExplodeScene {...QDD_JOINT} />
            <ProcessLoop loop={MAGNET_PRESS_LOOP} />
        </>,
    );
    await waitFor(() => expect(view.container.querySelectorAll('figure[data-mode="live"]')).toHaveLength(1));
    const dormant = view.container.querySelector('figure[data-mode="poster"]') as HTMLElement;
    const wake = dormant.querySelector(".x3-wake") as HTMLButtonElement;
    expect(wake).not.toBeNull();
    act(() => wake.click());
    await waitFor(() => expect(dormant.dataset.mode).toBe("live"));
    expect(view.container.querySelectorAll('figure[data-mode="live"]')).toHaveLength(1);
    view.unmount();
    expect(liveKey()).toBeNull();
});

test("a frame that waits to be asked goes live on a tap, and stays named", async () => {
    setWebGLSupport(true);
    const view = render(
        <SceneFrame title="An actuator, taken apart" poster="/posters/home-hero.webp" wake="tap">
            {() => <div data-testid="scene" />}
        </SceneFrame>,
    );
    const frame = view.getByRole("figure", { name: "An actuator, taken apart" });
    expect(frame.dataset.mode).toBe("poster");
    fireEvent.click(view.getByRole("button", { name: "Show An actuator, taken apart in 3D" }));
    await view.findByTestId("scene");
    expect(frame.dataset.mode).toBe("live");
    expect(frame.getAttribute("aria-label")).toBe("An actuator, taken apart");
});

test("a scene that fails to load puts its poster back and spares the page", async () => {
    setWebGLSupport(true);
    const Missing = lazy(() => Promise.reject(new Error("chunk is gone")));
    const quiet = console.error;
    console.error = () => {};
    try {
        const view = render(
            <main>
                <h1>Specifications</h1>
                <SceneFrame title="Stack" poster="/posters/product-concept.webp" wake="auto">
                    {() => <Missing />}
                </SceneFrame>
            </main>,
        );
        const frame = view.getByRole("figure", { name: "Stack" });
        await waitFor(() => expect(frame.dataset.mode).toBe("poster"));
        expect(view.getByRole("heading", { name: "Specifications" })).toBeDefined();
        expect(frame.querySelector("img.x3-poster")?.getAttribute("src")).toBe("/posters/product-concept.webp");
        // Trying again would only fail again, so nothing offers to.
        expect(frame.querySelector(".x3-wake")).toBeNull();
    } finally {
        console.error = quiet;
    }
});

test("scroll progress runs 0 below the fold to 1 in the upper third", () => {
    expect(scrollProgress(900, 800)).toBe(0);
    expect(scrollProgress(800, 800)).toBe(0);
    expect(scrollProgress(400, 800)).toBeCloseTo(400 / 544);
    expect(scrollProgress(100, 800)).toBe(1);
    expect(scrollProgress(0, 0)).toBe(0);
});

test("a scene that lost the live slot is not ready until its new canvas is", () => {
    setWebGLSupport(true);
    let ready = () => {};
    const view = render(
        <SceneFrame title="One" poster="/one.webp" wake="auto">
            {({ onReady }) => {
                ready = onReady;
                return <i data-testid="scene" />;
            }}
        </SceneFrame>,
    );
    const fig = view.container.querySelector("figure.x3") as HTMLElement;
    const own = liveKey() as string;
    expect(fig.dataset.ready).toBe("false");
    act(() => ready());
    expect(fig.dataset.ready).toBe("true");
    act(() => claimLive("another scene"));
    expect([fig.dataset.mode, fig.dataset.ready]).toEqual(["poster", "false"]);
    act(() => claimLive(own));
    expect([fig.dataset.mode, fig.dataset.ready]).toEqual(["live", "false"]);
    act(() => ready());
    expect(fig.dataset.ready).toBe("true");
});
