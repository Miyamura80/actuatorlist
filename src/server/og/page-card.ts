import { BENCHMARK_RUNS } from "@/benchmarks";
import { ACTUATORS, ROBOTS } from "@/catalog";
import { comparisonDirectory } from "@/catalog/comparison-registry";
import { HUMANOIDS } from "@/humanoids";
import { FLOW_VIEWS, dollarTotal, formatUsd } from "@/market";
import { OPEN_ROBOTS } from "@/open-source";
import { FAMILIES } from "@/patents";
import { DIRECTORY } from "@/people";
import { PRICE_POINTS } from "@/prices/history";
import { SDK_BRANDS } from "@/sdk";
import { HUB_COUNTRIES, HUB_STOPS } from "@/supply-chain/hub";
import { JOINTS } from "@/supply-chain/idiot/model";
import { regionMapFrame, regionPins } from "@/supply-chain/metals/region-map";
import { METAL_REGIONS, metalRegionPath } from "@/supply-chain/metals/regions";
import { TREND_CHARTS } from "@/trends";
import type { Page } from "../agent/page-types";
import { type Drawing, INK, box, mono } from "./draw";
import { PAD, fit, frame, words } from "./frame";
import { countryMap, regionMap } from "./map-art";

// Every other page: its title, one figure from its own data and one picture.

interface Look {
    // A file under frontend/public, or raw SVG (drawn when first asked for).
    art: { src: string } | { svg: () => string };
    stat?: readonly [value: string | number, label: string];
    // Overrides the page title where that reads badly large.
    title?: string;
    sub?: string;
}

const poster = (name: string) => ({ src: `/posters/${name}.webp` });
const thumb = (name: string) => ({ src: `/sc-thumbs/${name}.webp` });

const idiot = JOINTS.map((j) => Math.round(j.index));
const today = dollarTotal(FLOW_VIEWS[0] as (typeof FLOW_VIEWS)[number]);
const hub = (href: string): Look["stat"] => {
    const stop = HUB_STOPS.find((s) => s.href === href);
    return stop?.count ? [stop.count, stop.unit ?? ""] : undefined;
};

const LOOKS: Record<string, Look> = {
    "/actuators": {
        art: poster("precision-joint"),
        stat: [ACTUATORS.length, "actuators"],
    },
    "/compare": {
        art: poster("bom-harmonic-frameless"),
        stat: [comparisonDirectory(ACTUATORS).length, "ready-made comparisons"],
    },
    "/robots": { art: poster("robot-quadruped"), stat: [ROBOTS.length, "robots"] },
    "/humanoids": {
        art: poster("robot-humanoid"),
        stat: [HUMANOIDS.length, "humanoids"],
    },
    "/open-source": {
        art: poster("robot-arm"),
        stat: [OPEN_ROBOTS.length, "robots you can build"],
    },
    "/guides": { art: poster("roller-vs-ball-screw") },
    "/guides/robot-actuator-selection": { art: poster("axial-flux-explode") },
    "/guides/humanoid-robot-actuators": { art: poster("robot-humanoid") },
    "/tools/motor-torque-calculator": { art: poster("magnet-rotor") },
    "/tools/robot-arm-torque-calculator": { art: poster("robot-arm") },
    "/benchmarks": {
        art: poster("strain-wave-test-loop"),
        stat: [BENCHMARK_RUNS.length, "measured runs"],
    },
    "/heat": { art: poster("induction-explode") },
    "/sdk": {
        art: poster("encoder-calibration-loop"),
        stat: [SDK_BRANDS.length, "brands checked"],
    },
    "/people": { art: poster("robot-humanoid"), stat: [DIRECTORY.length, "people"] },
    "/trends": {
        art: poster("roller-screw-assembly-loop"),
        stat: [TREND_CHARTS.length, "charts"],
    },
    "/market": {
        art: thumb("making-line"),
        stat: today
            ? [formatUsd(today), "robot joints in 2025, our estimate"]
            : undefined,
    },
    "/prices": {
        art: thumb("bom-pedestals"),
        stat: [PRICE_POINTS.length, "dated prices"],
    },
    "/patents": {
        art: poster("cycloidal-loop"),
        stat: [FAMILIES.length.toLocaleString("en-US"), "patent families listed"],
    },
    "/sc": {
        art: poster("open-pit-mining-loop"),
        stat: [HUB_COUNTRIES.length + HUB_STOPS.length, "maps and guides"],
    },
    "/metals": { art: poster("magnet-press-loop"), stat: hub("/metals") },
    "/metals/market": { art: poster("strip-casting-loop") },
    "/metals/startups": { art: thumb("startups-fleet"), stat: hub("/metals/startups") },
    "/metals/investors": {
        art: thumb("investors-hand"),
        stat: hub("/metals/investors"),
    },
    "/policy": { art: poster("magnetic-pole-writing-loop"), stat: hub("/policy") },
    "/manufacturing": { art: poster("flexspline-hobbing-loop") },
    "/alts": { art: thumb("alts-quad") },
    "/bom": { art: thumb("bom-pedestals"), stat: hub("/bom") },
    "/idiot": {
        art: poster("bom-optimus-linear"),
        stat: [
            `${Math.min(...idiot)} to ${Math.max(...idiot)}x`,
            "the price of the metal inside",
        ],
    },
    ...Object.fromEntries(
        JOINTS.map((j) => [
            `/bom/${j.slug}`,
            {
                art: poster(`bom-${j.slug}`),
                stat: [`${Math.round(j.index)}x`, "the price of its metal"],
            },
        ]),
    ),
    ...Object.fromEntries(
        HUB_COUNTRIES.map((c) => [
            c.href,
            {
                art: { svg: () => countryMap(c.code, c.geo, c.points) },
                stat: [c.companies, "companies mapped"],
            },
        ]),
    ),
    ...Object.fromEntries(
        METAL_REGIONS.map((r) => {
            const pins = regionPins(r);
            const points = pins.map((p) => [p.lon, p.lat] as const);
            const svg = () => regionMap(regionMapFrame(r).box, r.countries, points);
            return [
                metalRegionPath(r.slug),
                {
                    art: { svg },
                    stat:
                        pins.length > 1
                            ? [pins.length, "mines and plants mapped"]
                            : undefined,
                    title: r.name,
                    sub: "Magnet metals",
                },
            ];
        }),
    ),
};

// Pages with nothing of their own to show, and any page added later.
const PLAIN: Look = { art: poster("product-concept") };

export function pageCard(page: Pick<Page, "path" | "title">): Drawing {
    const look = LOOKS[page.path] ?? PLAIN;
    const { art, stat } = look;
    // "Japan: actuator supply chain" reads as a title and a line under it.
    const parts = page.title.split(": ");
    const title = look.title ?? parts[0] ?? page.title;
    const sub = look.sub ?? parts[1] ?? "";
    return {
        pictures:
            "src" in art
                ? [
                      {
                          src: art.src,
                          left: 560,
                          top: 116,
                          width: 640,
                          height: 430,
                          kind: "render",
                      },
                  ]
                : [],
        svg: "svg" in art ? art.svg() : undefined,
        body: frame(
            box(
                {
                    position: "absolute",
                    left: PAD,
                    top: 112,
                    width: 530,
                    height: 456,
                    flexDirection: "column",
                    justifyContent: "center",
                },
                words(
                    title,
                    fit(title, [
                        [14, 82],
                        [28, 66],
                        [40, 56],
                        [99, 50],
                    ]),
                    { fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 },
                ),
                sub &&
                    box(
                        {
                            fontSize: 32,
                            fontWeight: 600,
                            color: INK.muted,
                            marginTop: 14,
                        },
                        `${sub[0]?.toUpperCase()}${sub.slice(1)}`,
                    ),
                stat &&
                    box(
                        { flexDirection: "column", marginTop: 34 },
                        box(
                            {
                                fontSize: 60,
                                fontWeight: 800,
                                color: INK.cyan,
                                lineHeight: 1,
                            },
                            String(stat[0]),
                        ),
                        box({ ...mono(24), marginTop: 8 }, stat[1]),
                    ),
            ),
        ),
    };
}
