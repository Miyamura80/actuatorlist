import { useEffect, useState } from "react";

const SECTIONS = [
    { id: "highlights", label: "Highlights", path: "M4 20v-7m6 7V4m6 16V9m5 11H2" },
    { id: "scatter", label: "Torque vs Cost", path: "M3 3v18h18M7 9h.5m2 6h.5m3-9h.5M17 12h.5m2 5h.5" },
    { id: "tradeoff", label: "Compliance vs Precision", path: "M3 18 9 6l6 12 6-12M3 6l6 12L15 6l6 12" },
];

export function SectionNav() {
    const [active, setActive] = useState("highlights");

    useEffect(() => {
        const ids = SECTIONS.map((n) => n.id);
        const obs = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (e.isIntersecting) setActive(e.target.id);
                }
            },
            { rootMargin: "-45% 0px -50% 0px" },
        );
        for (const id of ids) {
            const el = document.getElementById(id);
            if (el) obs.observe(el);
        }
        return () => obs.disconnect();
    }, []);

    const goTo = (id: string) => {
        setActive(id);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(id)?.scrollIntoView({
            behavior: reduced ? "instant" : "smooth",
            block: "start",
        });
    };

    return (
        <nav className="section-nav" aria-label="Leaderboard sections">
            {SECTIONS.map(({ id, label, path }) => (
                <button
                    type="button"
                    key={id}
                    aria-current={active === id ? "location" : undefined}
                    onClick={() => goTo(id)}
                >
                    <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor"
                        strokeWidth="1.8" fill="none" strokeLinecap="round" aria-hidden="true">
                        <path d={path} />
                    </svg>
                    {label}
                </button>
            ))}
        </nav>
    );
}
