import type { Actuator } from "@/catalog/types";
import { FIGURES, NO_PHOTO, figureText, photoOf, shortName } from "./actuator-card";
import { type Drawing, type El, INK, box, mono } from "./draw";
import { PAD, fit, frame, words } from "./frame";

// /comparisons/<a>-vs-<b>: both products and the figures they share. No winner
// is marked: catalog ratings are not measured under the same conditions.

const SIDE = 350;
const TOP = 112;

function side(a: Actuator, left: number): El {
    const name = shortName(a);
    return box(
        {
            position: "absolute",
            left,
            top: TOP + 296,
            width: SIDE,
            flexDirection: "column",
            alignItems: "center",
        },
        words(
            name,
            fit(name, [
                [16, 35],
                [32, 30],
                [99, 25],
            ]),
            { fontWeight: 800, lineHeight: 1.12, justifyContent: "center" },
        ),
        ...[!a.verified && "Unverified specs", !a.image_url && NO_PHOTO].flatMap(
            (note) => (note ? [box({ ...mono(18), marginTop: 8 }, note)] : []),
        ),
    );
}

export function comparisonCard(a: Actuator, b: Actuator): Drawing {
    const rows = FIGURES.flatMap((f) => {
        const pair = [figureText(a, f), figureText(b, f)];
        return pair.every(Boolean) ? [{ label: f.label, pair }] : [];
    });
    // Price last, whatever else fits above it.
    const shown = [...rows.slice(0, -1).slice(0, 3), ...rows.slice(-1)];
    const caveat = shown.some((r) => r.pair.some((v) => v?.endsWith("*")));
    const right = 1200 - PAD - SIDE;
    const middle = { left: PAD + SIDE + 24, width: right - PAD - SIDE - 48 };
    return {
        pictures: [
            photoOf(a, { left: PAD, top: TOP, width: SIDE, height: 280 }),
            photoOf(b, { left: right, top: TOP, width: SIDE, height: 280 }),
        ],
        body: frame(
            side(a, PAD),
            side(b, right),
            box(
                {
                    position: "absolute",
                    ...middle,
                    top: TOP,
                    height: 440,
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "space-between",
                },
                box(
                    { fontSize: 60, fontWeight: 800, color: INK.cyan, lineHeight: 1 },
                    "vs",
                ),
                ...shown.map((r) =>
                    box(
                        {
                            flexDirection: "column",
                            width: "100%",
                            padding: "0 4px 10px",
                            borderBottom: `1px solid ${INK.line}`,
                        },
                        box({ ...mono(19), justifyContent: "center" }, r.label),
                        box(
                            {
                                justifyContent: "space-between",
                                fontSize: 29,
                                fontWeight: 800,
                            },
                            ...r.pair.map((v) => box({}, v)),
                        ),
                    ),
                ),
            ),
            box(
                { position: "absolute", left: PAD, top: 572, ...mono(18) },
                caveat ? "* See the caveat on the page" : "",
            ),
        ),
    };
}
