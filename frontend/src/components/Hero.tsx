import { useEffect, useRef, useState } from "react";
import assembly from "../assets/rotary-assembly.webp";
import { Link } from "../lib/router";
import { EXPLODED_H, EXPLODED_W, drawExplodedActuator } from "../lib/exploded-actuator";

export function Hero({ count, brands }: { count: number; brands: number }) {
    const [schematic, setSchematic] = useState(false);
    return (
        <header className="hero">
            <div className="hero-main">
                <h1>
                    Independent<br /> analysis of<br /> <span>actuators</span>
                </h1>
                <p className="hero-sub">Compare torque, weight and price across {brands} brands.</p>
                <Link to="/actuators?view=list" className="cta-primary hero-cta">
                    Browse {count} actuators
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 12h17m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.8" fill="none" />
                    </svg>
                </Link>
            </div>
            <div className="hero-art">
                {schematic ? <ExplodedCanvas /> : <Assembly />}
                <button type="button" className="hero-toggle" onClick={() => setSchematic(!schematic)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d={schematic
                            ? "M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10"
                            : "M2 7l10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"} />
                    </svg>
                    {schematic ? "Render" : "Schematic"}
                </button>
            </div>
        </header>
    );
}

function Assembly() {
    return (
        <svg className="assembly" viewBox="0 0 1000 500" role="img"
            aria-label="Exploded rotary actuator with housing, stator, rotor, planetary stage and output flange">
            <path className="assembly-axis" d="M0 166 1000 350" strokeDasharray="10 6 2 6" />
            <image href={assembly} width="1000" height="500" />
            <g className="assembly-labels">
                <path d="M110 136 54 80V57M337 331v71l-35 35M477 198V107l36-36M626 376v53l-28 28M805 240l58-58v-42" />
                <circle cx="110" cy="136" r="4" />
                <circle cx="337" cy="331" r="4" />
                <circle cx="477" cy="198" r="4" />
                <circle cx="626" cy="376" r="4" />
                <circle cx="805" cy="240" r="4" />
                <text x="54" y="45">Housing</text>
                <text x="302" y="462">Stator</text>
                <text x="513" y="59">Rotor</text>
                <text x="598" y="482">Planetary</text>
                <text x="863" y="128">Output flange</text>
            </g>
        </svg>
    );
}

// Animated exploded view. Paints a complete frame on mount, pauses off screen,
// and holds a single still frame under prefers-reduced-motion.
function ExplodedCanvas() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const cv = ref.current;
        const ctx = cv?.getContext("2d");
        if (!cv || !ctx) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let raf = 0;
        let visible = true;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = cv.clientWidth || EXPLODED_W;
            const width = Math.round(w * dpr);
            const height = Math.round(w * (EXPLODED_H / EXPLODED_W) * dpr);
            // Observing CSS size must not repeatedly reset an unchanged canvas.
            if (cv.width !== width || cv.height !== height) {
                cv.width = width;
                cv.height = height;
            }
            ctx.setTransform(cv.width / EXPLODED_W, 0, 0, cv.height / EXPLODED_H, 0, 0);
        };
        const loop = (t: number) => {
            drawExplodedActuator(ctx, t, false);
            raf = requestAnimationFrame(loop);
        };
        const start = () => {
            cancelAnimationFrame(raf);
            if (motion.matches) drawExplodedActuator(ctx, 0, true);
            else if (visible) raf = requestAnimationFrame(loop);
        };
        const onResize = () => {
            resize();
            drawExplodedActuator(ctx, performance.now(), motion.matches);
        };

        onResize();
        start();
        motion.addEventListener("change", start);
        window.addEventListener("resize", onResize);
        const ro =
            typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
        ro?.observe(cv);
        const io =
            typeof IntersectionObserver === "undefined"
                ? null
                : new IntersectionObserver(([entry]) => {
                      visible = entry.isIntersecting;
                      if (visible) start();
                      else cancelAnimationFrame(raf);
                  });
        io?.observe(cv);
        // Labels use JetBrains Mono; repaint once the webfont is in.
        document.fonts?.ready.then(() => drawExplodedActuator(ctx, performance.now(), motion.matches));

        return () => {
            cancelAnimationFrame(raf);
            motion.removeEventListener("change", start);
            window.removeEventListener("resize", onResize);
            ro?.disconnect();
            io?.disconnect();
        };
    }, []);

    return (
            <canvas
                ref={ref}
                width={EXPLODED_W}
                height={EXPLODED_H}
                role="img"
                aria-label="Exploded view of a rotary actuator: housing, stator, rotor, planetary gear stage and output flange along one axis"
            />
    );
}
