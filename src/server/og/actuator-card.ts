import { fieldCaveat, isReducerFamily } from "@/catalog/evidence";
import type { Actuator } from "@/catalog/types";
import { categoryLabel } from "../agent/catalog-md";
import { usd } from "../agent/md";
import { actuatorSeoTitle } from "../agent/seo-titles";
import { type Drawing, type El, INK, type Picture, box, mono } from "./draw";
import { PAD, clamp, fit, frame, words } from "./frame";

// /actuators/<id>: the photo, the name and the figures that are published.

export interface Figure {
    label: string;
    field:
        | "peak_force_n"
        | "stroke_mm"
        | "peak_torque_nm"
        | "rated_torque_nm"
        | "weight_g"
        | "torque_density_nm_per_kg"
        | "max_speed_rpm"
        | "price_usd";
    unit: string;
}

export const FIGURES: readonly Figure[] = [
    { label: "Peak force", field: "peak_force_n", unit: "N" },
    { label: "Stroke", field: "stroke_mm", unit: "mm" },
    { label: "Peak torque", field: "peak_torque_nm", unit: "N·m" },
    { label: "Rated torque", field: "rated_torque_nm", unit: "N·m" },
    { label: "Weight", field: "weight_g", unit: "g" },
    { label: "Torque density", field: "torque_density_nm_per_kg", unit: "N·m/kg" },
    { label: "Max speed", field: "max_speed_rpm", unit: "rpm" },
    { label: "Price", field: "price_usd", unit: "" },
];

// A trailing asterisk points at a caveat spelled out on the page.
export function figureText(a: Actuator, f: Figure): string | null {
    const value = a[f.field] ?? null;
    if (f.field === "price_usd") return usd(value).replace("quote only", "Quote only");
    if (value === null) return null;
    // Two decimals on small ratings: 0.85 must not read as 0.8.
    const digits = value < 10 ? 2 : 1;
    const text = value.toLocaleString("en-US", { maximumFractionDigits: digits });
    return `${text} ${f.unit}${fieldCaveat(a, f.field) ? "*" : ""}`;
}

export function photoOf(a: Actuator, at: Omit<Picture, "src" | "kind">): Picture {
    return a.image_url
        ? { ...at, src: a.image_url, kind: "photo" }
        : {
              // The whole render, uncropped, centred where the photo would be.
              left: at.left,
              top: at.top + Math.round((at.height - (at.width * 9) / 16) / 2),
              width: at.width,
              height: Math.round((at.width * 9) / 16),
              src: "/posters/product-concept.webp",
              kind: "render",
          };
}

export const NO_PHOTO = "Illustration, not this model";

export const shortName = (a: Actuator) => actuatorSeoTitle(a).replace(/ specs$/, "");

function tile(label: string, value: string): El {
    return box(
        {
            flexDirection: "column",
            width: 286,
            padding: "14px 18px 16px",
            background: INK.panel,
            border: `1px solid ${INK.line}`,
        },
        box(mono(20), label),
        box(
            {
                fontSize: fit(value, [
                    [11, 38],
                    [13, 33],
                    [40, 28],
                ]),
                fontWeight: 800,
            },
            value,
        ),
    );
}

// Up to four figures, the price always among them.
function figures(a: Actuator): { label: string; value: string }[] {
    const all = FIGURES.flatMap((f) => {
        const value = figureText(a, f);
        return value ? [{ label: f.label, value }] : [];
    });
    if (
        !all.some((r) => r.label !== "Price" && r.label !== "Weight") &&
        a.rated_torque_nm === null &&
        a.voltage_v !== null
    )
        all.unshift({ label: "Supply", value: `${a.voltage_v} V` });
    return [...all.slice(0, -1).slice(0, 3), ...all.slice(-1)];
}

export function actuatorCard(a: Actuator): Drawing {
    const name = shortName(a);
    const rows = figures(a);
    const notes = [
        !a.verified && "Unverified specs",
        rows.some((r) => r.value.endsWith("*")) && "* See the caveat on the page",
    ].filter(Boolean);
    const type = isReducerFamily(a.id) ? "Reducer" : categoryLabel(a.category);
    return {
        pictures: [photoOf(a, { left: 700, top: 112, width: 444, height: 420 })],
        body: frame(
            box(
                {
                    position: "absolute",
                    left: PAD,
                    top: 112,
                    width: 584,
                    height: 420,
                    flexDirection: "column",
                    justifyContent: "space-between",
                },
                box(
                    { flexDirection: "column", gap: 10 },
                    box(
                        { ...mono(21, INK.cyan), ...clamp(1) },
                        [type, a.country].filter(Boolean).join(" · "),
                    ),
                    words(
                        name,
                        fit(name, [
                            [16, 66],
                            [26, 56],
                            [40, 46],
                            [99, 38],
                        ]),
                        { fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5 },
                    ),
                ),
                box(
                    { flexWrap: "wrap", gap: 12, width: 584 },
                    ...rows.map((r) => tile(r.label, r.value)),
                ),
            ),
            box(
                { position: "absolute", left: PAD, top: 556, ...mono(20) },
                notes.join(" · "),
            ),
            box(
                {
                    position: "absolute",
                    left: 700,
                    top: 556,
                    width: 444,
                    justifyContent: "flex-end",
                    ...mono(20),
                },
                a.image_url ? "" : NO_PHOTO,
            ),
        ),
    };
}
