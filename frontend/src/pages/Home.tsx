import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { useMemo } from "react";
import { ACTUATORS } from "../lib/data";
import { num } from "../lib/format";
import { Link } from "../lib/router";
import { RobotArt } from "../components/RobotArt";
import type { RobotKind } from "../components/RobotArt";
import { RobotShowcase } from "../components/RobotShowcase";

interface Cat {
    key: RobotKind;
    label: string;
    useCase: string;
    blurb: string;
}

const CATS: Cat[] = [
    {
        key: "robot_arm",
        label: "Robot arms",
        useCase: "robot_arm",
        blurb: "Precision joints for cobots, manipulators and pick-and-place cells.",
    },
    {
        key: "humanoid",
        label: "Humanoids",
        useCase: "humanoid_joint",
        blurb: "Hip, knee and shoulder joints for bipedal robots.",
    },
    {
        key: "quadruped",
        label: "Quadrupeds",
        useCase: "quadruped_leg",
        blurb: "High-torque proprioceptive legs for legged robots.",
    },
];

export function Home({ menuOpen = false }: { menuOpen?: boolean }) {
    const counts = useMemo(() => {
        const m = new Map<string, number>();
        for (const a of ACTUATORS)
            for (const u of a.use_cases ?? []) m.set(u, (m.get(u) ?? 0) + 1);
        return m;
    }, []);

    return (
        <div className="home-page">
            <PublicHeader path="/robots" initialOpen={menuOpen} />

            <section className="home-hero">
                <h1>
                    Robots, by what
                    <br />
                    moves them
                </h1>
                <p className="home-hero-sub">Pick a robot type and see the joints that fit it.</p>
            </section>

            <section className="home-cats">
                <h2 className="sr-only">Browse by robot type</h2>
                <div className="cat-bento">
                    {CATS.map((cat) => (
                        <CatCard
                            key={cat.key}
                            cat={cat}
                            count={counts.get(cat.useCase) ?? 0}
                        />
                    ))}
                </div>
            </section>

            <RobotShowcase />

            <Link to="/actuators?view=list" className="all-cta">
                <span className="all-cta-title">Browse all {ACTUATORS.length} actuators</span>
                <span className="all-cta-go" aria-hidden="true">→</span>
            </Link>
                <PublicFooter />
        </div>
    );
}

function CatCard({ cat, count }: { cat: Cat; count: number }) {
    return (
        <Link
            to={`/actuators?view=list&use=${cat.useCase}`}
            className="cat-card"
            aria-label={`${cat.label}: ${count} actuators`}
        >
            <div className="cat-thumb">
                <RobotArt kind={cat.key} framing="plain" />
            </div>
            <div className="cat-meta">
                <div className="cat-meta-top">
                    <h3 className="cat-name">{cat.label}</h3>
                    <span className="cat-count">{num(count)}</span>
                </div>
                <p className="cat-blurb">{cat.blurb}</p>
            </div>
        </Link>
    );
}
