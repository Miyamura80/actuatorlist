import { type El, HEIGHT, INK, type Style, WIDTH, box, mono } from "./draw";

// What every card shares: the mark, the address and the beta badge up top.

export const PAD = 56;

const mark = (): El => {
    const line = (props: Record<string, unknown>, type = "circle"): El => ({
        type,
        props: { fill: "none", stroke: INK.cyan, ...props },
    });
    const at = (r: number, a: number) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
    const slots = Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = at(30, (i * Math.PI) / 6);
        const [x2, y2] = at(40, (i * Math.PI) / 6);
        return line({ x1, y1, x2, y2, strokeWidth: 3 }, "line");
    });
    return {
        type: "svg",
        props: {
            width: 44,
            height: 44,
            viewBox: "0 0 100 100",
            children: [
                line({ cx: 50, cy: 50, r: 47, strokeWidth: 3.5 }),
                line({ cx: 50, cy: 50, r: 29, strokeWidth: 2 }),
                ...slots,
                line({ cx: 50, cy: 50, r: 13, strokeWidth: 3.5 }),
                line(
                    {
                        x: 45,
                        y: 45,
                        width: 10,
                        height: 10,
                        fill: INK.cyan,
                        stroke: "none",
                    },
                    "rect",
                ),
            ],
        },
    };
};

export function frame(...children: El[]): El {
    return box(
        {
            position: "relative",
            width: WIDTH,
            height: HEIGHT,
            fontFamily: "Inter",
            color: INK.text,
        },
        box(
            { position: "absolute", left: PAD, top: 40, alignItems: "center", gap: 14 },
            mark(),
            box({ fontSize: 28, fontWeight: 600 }, "actuatorlist.com"),
            box(
                {
                    ...mono(18, INK.cyan),
                    border: `1px solid ${INK.line}`,
                    background: "#000",
                    padding: "3px 10px",
                },
                "beta",
            ),
        ),
        ...children,
    );
}

// The largest size at which text of this length still fits its box.
export function fit(
    text: string,
    steps: readonly [chars: number, size: number][],
): number {
    return (
        steps.find(([chars]) => text.length <= chars)?.[1] ?? steps.at(-1)?.[1] ?? 40
    );
}

export function clamp(lines: number): Style {
    return { display: "block", lineClamp: lines };
}

// Text that wraps only at spaces, so a model number never breaks at a hyphen.
export function words(text: string, size: number, style: Style = {}): El {
    return box(
        {
            flexWrap: "wrap",
            columnGap: Math.round(size * 0.26),
            fontSize: size,
            ...style,
        },
        ...text.split(" ").map((word) => box({ whiteSpace: "nowrap" }, word)),
    );
}
