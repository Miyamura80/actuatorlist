import type { Actuator } from "../types";

// A linear actuator seen from the side: body, screw thread and rod. The rod is
// drawn longer for a longer stroke, the body thicker for a stronger part.
export function LinearThumb({ actuator: a, accent, className }: { actuator: Actuator; accent: string; className?: string }) {
    const level = (v: number | null | undefined, lo: number, hi: number) =>
        v ? Math.min(1, Math.max(0, Math.log(v / lo) / Math.log(hi / lo))) : 0.5;
    const rod = 34 + 44 * level(a.stroke_mm, 10, 300);
    const half = 17 + 17 * level(a.peak_force_n, 50, 8000);
    const body = 152 - rod;
    const end = 18 + body;
    const thread = Array.from({ length: Math.floor((body - 46) / 7) }, (_, i) => `M${44 + i * 7} ${100 + half * 0.45}l5 ${-half * 0.9}`).join("");
    const line = { fill: "none", stroke: "var(--cyan)" };
    return (
        <svg viewBox="0 0 200 200" className={className ?? "thumb-svg"} role="img" aria-label={`${a.name} render`} preserveAspectRatio="xMidYMid meet">
            <g transform="rotate(-35 100 100) translate(4 0)">
                <circle cx="10" cy="100" r="8" {...line} strokeWidth="2.2" />
                <rect x="18" y={100 - half} width={body} height={half * 2} {...line} strokeWidth="2.4" />
                <path d={`M36 ${100 - half}v${half * 2}M${end - 9} ${100 - half}v${half * 2}`} {...line} strokeWidth="1.4" />
                <path d={thread} {...line} strokeWidth="1.4" opacity="0.55" />
                <rect x={end} y="93" width={rod} height="14" fill="var(--panel-2)" stroke={accent} strokeWidth="2" />
                <circle cx={end + rod + 8} cy="100" r="8" {...line} strokeWidth="2.2" />
            </g>
        </svg>
    );
}
