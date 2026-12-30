import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { ACTUATORS } from "../lib/data";
import { Link } from "../lib/router";
import { BrandMark } from "../components/BrandMark";
import { RobotShowcase } from "../components/RobotShowcase";

export function Home({ menuOpen = false }: { menuOpen?: boolean }) {
    return (
        <div className="home-page">
            <PublicHeader path="/robots" initialOpen={menuOpen} />

            <section className="home-hero">
                <BrandMark size={54} className="hero-mark" />
                <h1>
                    Independent analysis
                    <br />
                    of actuators
                </h1>
                <p className="home-hero-sub">
                    Compare rotary actuators for robot builders. Pick a robot type to
                    see its robots and the joints that fit, or browse the full
                    ranked dataset.
                </p>
            </section>

            <RobotShowcase />

            <Link to="/actuators" className="all-cta">
                <span className="all-cta-title">Browse all {ACTUATORS.length} actuators</span>
                <span className="all-cta-go" aria-hidden="true">→</span>
            </Link>
                <PublicFooter />
        </div>
    );
}
