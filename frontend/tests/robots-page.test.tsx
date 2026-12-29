// /robots: one robot at a time, a card per joint, driven by ?kind= and #id.
import "./happydom";
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { placeJoints, zonesOf } from "../src/pages/robots/joint-zones";
import { RobotsPage } from "../src/pages/robots/RobotsPage";
import { ROBOTS } from "../src/lib/robots";
import { figureSpots } from "../src/three/looks/figure-spots";
import { parseRobot } from "../src/three/looks/robot-file";
import type { RobotKind } from "../src/types";

afterEach(() => {
    cleanup();
    window.history.replaceState({}, "", "/robots");
});

const open = (url: string) => {
    window.history.replaceState({}, "", url);
    return render(<RobotsPage />);
};
const shown = (c: HTMLElement) => c.querySelector(".rb-head h2")?.firstChild?.textContent;
const strip = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>(".rb-strip a")].map((a) => a.dataset.robot);
const joints = (c: HTMLElement) => [...c.querySelectorAll(".rb-joint h3")].map((h) => h.lastChild?.textContent).sort();
const quadrupeds = ROBOTS.filter((r) => r.kind === "quadruped");

describe("joint zones", () => {
    test("every published joint has a place on the robot", () => {
        const lost = ROBOTS.flatMap((r) => {
            const placed = new Set(placeJoints(r).flatMap((p) => p.joints));
            return r.joints.filter((j) => !placed.has(j)).map((j) => `${r.id}: ${j.role}`);
        });
        expect(lost).toEqual([]);
    });

    test("numbered arm joints follow the numbers, on six and seven axes", () => {
        const at = (id: string, role: string) => {
            const r = ROBOTS.find((x) => x.id === id);
            if (!r) throw new Error(id);
            return placeJoints(r).filter((p) => p.joints.some((j) => j.role === role)).map((p) => p.zone.name).sort();
        };
        expect(at("i2rt-yam", "Shoulder (J1-J3)")).toEqual(["Base", "Elbow", "Shoulder"]);
        expect(at("franka-research-3", "Wrist (A5-A7)")).toEqual(["Forearm", "Wrist"]);
        expect(at("i2rt-yam-7", "Upper arm (J3-J4)")).toEqual(["Elbow", "Shoulder"]);
    });

    test("dots sit on the joints of the pictured robots", async () => {
        for (const kind of ["humanoid", "robot_arm", "quadruped"] as RobotKind[]) {
            const zones = zonesOf(kind);
            const file = await parseRobot(await Bun.file(new URL(`../public/robot-models/${kind}.bin`, import.meta.url)).arrayBuffer());
            const spots = figureSpots(kind, file, zones.map((z) => z.on));
            zones.forEach((z, i) => {
                const [x, y] = spots[i] as [number, number];
                expect(Math.hypot(x - z.at[0], y - z.at[1])).toBeLessThan(1);
            });
        }
    });
});

describe("robots page", () => {
    test("lists every robot and opens on one with its joints", () => {
        const { container } = open("/robots");
        expect(strip(container)).toEqual(ROBOTS.map((r) => r.id));
        expect(shown(container)).toBe("Asimov 1");
        expect(joints(container)).toEqual(["Ankle", "Elbow", "Head", "Hip", "Knee", "Shoulder", "Waist", "Wrist"]);
    });

    test("?kind= narrows the strip; chips change it and keep a robot that still fits", () => {
        const { container, getByRole } = open("/robots?kind=quadruped");
        expect(strip(container)).toEqual(quadrupeds.map((r) => r.id));
        fireEvent.click(container.querySelector('[data-robot="boston-dynamics-spot"]') as Element);
        expect(shown(container)).toBe("Spot");
        const group = within(getByRole("group", { name: "Robot type" }));
        fireEvent.click(group.getByRole("button", { name: /^All/ }));
        expect(window.location.search + window.location.hash).toBe("#boston-dynamics-spot");
        fireEvent.click(group.getByRole("button", { name: /^Robot arms/ }));
        expect(window.location.hash).toBe("");
        expect(shown(container)).toBe("YAM");
    });

    test("a link to a robot outside the filter shows every kind", () => {
        const { container } = open("/robots?kind=quadruped#i2rt-yam");
        expect(shown(container)).toBe("YAM");
        expect(strip(container).length).toBe(ROBOTS.length);
    });

    test("a malformed or unknown robot in the link falls back to the first", () => {
        expect(shown(open("/robots#%E0%A4%A").container)).toBe("Asimov 1");
        cleanup();
        expect(shown(open("/robots#nobody").container)).toBe("Asimov 1");
    });

    test("unnamed motors read as such, with role and count", () => {
        const { container } = open("/robots#boston-dynamics-spot");
        const rows = [...container.querySelectorAll(".rb-motor")].map((r) => r.textContent).sort();
        expect(rows).toEqual(["Motor not named4× Hip x (abduction)", "Motor not named4× Hip y (flexion)", "Motor not named4× Knee"]);
    });

    test("a robot with no published joints says so instead of drawing one", () => {
        const { container } = open("/robots#cobot-proxie");
        expect(container.querySelector(".rb-map")).toBeNull();
        expect(container.querySelector(".rb-empty")?.textContent).toContain("has not published");
        // It drives on wheels, so no picture of an arm stands in for its photo.
        expect(container.querySelector(".rb-head .rb-tile")?.textContent).toBe("No photo yet");
    });

    test("a photo that fails to load gives way to our picture", () => {
        const { container } = open("/robots#unitree-g1");
        const tile = () => container.querySelector(".rb-head .rb-tile img") as HTMLImageElement;
        expect(tile().getAttribute("src")).toStartWith("/robot-images/");
        fireEvent.error(tile());
        expect(tile().getAttribute("src")).toBe("/posters/robot-figure-humanoid.webp");
    });

    test("figures show as icons until asked for; the switch covers motors too", () => {
        const { container, getByRole } = open("/robots#i2rt-yam");
        const price = () => container.querySelector(".rb-facts dd");
        expect(price()?.querySelector(".tier")?.getAttribute("data-n")).toBe("1");
        expect(container.querySelectorAll(".rb-motor .tier").length).toBeGreaterThan(0);
        fireEvent.click(getByRole("button", { name: "Numbers" }));
        expect(price()?.textContent).toBe("$2,999");
        expect(container.querySelector(".tier")).toBeNull();
        expect(container.querySelector(".rb-peak")?.textContent).toMatch(/N·m$/);
    });

    test("a catalog motor opens its specs, and picking another robot closes them", () => {
        const { container, getByRole, queryByRole } = open("/robots#i2rt-yam");
        const link = container.querySelector(".rb-motor a") as HTMLAnchorElement;
        expect(link.getAttribute("href")).toStartWith("/actuators/");
        fireEvent.click(link);
        expect(getByRole("dialog")).toBeTruthy();
        fireEvent.click(container.querySelector('[data-robot="unitree-go2"]') as Element);
        expect(queryByRole("dialog")).toBeNull();
    });

    test("charts load on demand, and a bar shows its robot within the filter", () => {
        const { container } = open("/robots?kind=quadruped");
        expect(container.querySelector(".barchart")).toBeNull();
        const fold = [...container.querySelectorAll("details")].find((d) => d.textContent?.includes("Compare 10 robots")) as HTMLDetailsElement;
        act(() => {
            fold.open = true;
            fold.dispatchEvent(new Event("toggle"));
        });
        fireEvent.click(container.querySelector(".bar-g") as Element);
        expect(window.location.search).toBe("?kind=quadruped");
        const id = window.location.hash.slice(1);
        expect(shown(container)).toBe(quadrupeds.find((r) => r.id === id)?.name);
    });

    test("payloads per arm and reach without a height keep their labels", () => {
        const more = (id: string) => {
            const { container } = open(`/robots#${id}`);
            const text = [...container.querySelectorAll(".rb-more .rb-facts > div")].map((d) => d.textContent);
            cleanup();
            return text;
        };
        expect(more("dexterity-mech")).toContain("Payload30.0 kg per arm");
        const mico = more("flexiv-mico-ultra").join("|");
        expect(mico).toContain("Reach");
        expect(mico).not.toContain("Height");
    });
});
