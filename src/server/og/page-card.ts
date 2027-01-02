import { BOM_SLUGS } from "@/supply-chain/bom/path";
import { HUB_COUNTRIES } from "@/supply-chain/hub";
import { regionMapFrame, regionPins } from "@/supply-chain/metals/region-map";
import { METAL_REGIONS, metalRegionPath } from "@/supply-chain/metals/regions";
import type { Page } from "../agent/page-types";
import { type Drawing, INK, box } from "./draw";
import { PAD, fit, frame, words } from "./frame";
import { countryMap, regionMap } from "./map-art";

// Every other page: its title and one picture. No counts or totals: apps keep
// a shared link's image for good, and these pages' numbers keep changing.

interface Look {
    // A file under frontend/public, or raw SVG (drawn when first asked for).
    art: { src: string } | { svg: () => string };
    // Overrides the page title where that reads badly large.
    title?: string;
    sub?: string;
}

const poster = (name: string): Look => ({ art: { src: `/posters/${name}.webp` } });
const thumb = (name: string): Look => ({ art: { src: `/sc-thumbs/${name}.webp` } });

const LOOKS: Record<string, Look> = {
    "/actuators": poster("precision-joint"),
    "/compare": poster("bom-harmonic-frameless"),
    "/robots": poster("robot-quadruped"),
    "/humanoids": poster("robot-humanoid"),
    "/open-source": poster("robot-arm"),
    "/guides": poster("roller-vs-ball-screw"),
    "/guides/robot-actuator-selection": poster("axial-flux-explode"),
    "/guides/humanoid-robot-actuators": poster("robot-humanoid"),
    "/guides/robot-arm-motors": poster("robot-arm"),
    "/tools/motor-torque-calculator": poster("magnet-rotor"),
    "/tools/robot-arm-torque-calculator": poster("robot-arm"),
    "/benchmarks": poster("strain-wave-test-loop"),
    "/heat": poster("induction-explode"),
    "/sdk": poster("encoder-calibration-loop"),
    "/people": poster("robot-humanoid"),
    "/trends": poster("roller-screw-assembly-loop"),
    "/market": thumb("making-line"),
    "/prices": thumb("bom-pedestals"),
    "/patents": poster("cycloidal-loop"),
    "/sc": poster("open-pit-mining-loop"),
    "/sc/cnc": poster("machining-loop"),
    "/metals": poster("magnet-press-loop"),
    "/metals/market": poster("strip-casting-loop"),
    "/metals/startups": thumb("startups-fleet"),
    "/metals/investors": thumb("investors-hand"),
    "/policy": poster("magnetic-pole-writing-loop"),
    "/manufacturing": poster("flexspline-hobbing-loop"),
    "/alts": thumb("alts-quad"),
    "/bom": thumb("bom-pedestals"),
    "/idiot": poster("bom-optimus-linear"),
    ...Object.fromEntries(
        BOM_SLUGS.map((slug) => [`/bom/${slug}`, poster(`bom-${slug}`)]),
    ),
    ...Object.fromEntries(
        HUB_COUNTRIES.map((c) => [
            c.href,
            { art: { svg: () => countryMap(c.code, c.geo, c.points) } },
        ]),
    ),
    ...Object.fromEntries(
        METAL_REGIONS.map((r) => {
            const points = regionPins(r).map((p) => [p.lon, p.lat] as const);
            const svg = () => regionMap(regionMapFrame(r).box, r.countries, points);
            return [
                metalRegionPath(r.slug),
                { art: { svg }, title: r.name, sub: "Magnet metals" },
            ];
        }),
    ),
};

// Pages with nothing of their own to show, and any page added later.
const PLAIN = poster("product-concept");

export function pageCard(page: Pick<Page, "path" | "title">): Drawing {
    const look = LOOKS[page.path] ?? PLAIN;
    const { art } = look;
    // "Japan: actuator supply chain" reads as a title and a line under it.
    const parts = page.title.split(": ");
    const title = look.title ?? parts[0] ?? page.title;
    const sub = look.sub ?? parts[1] ?? "";
    const size = fit(title, [
        [14, 82],
        [28, 66],
        [40, 56],
        [99, 50],
    ]);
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
                words(title, size, {
                    fontWeight: 800,
                    lineHeight: 1.05,
                    letterSpacing: -2,
                }),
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
            ),
        ),
    };
}
