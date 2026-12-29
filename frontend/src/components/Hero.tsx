import { lazy } from "react";
import { Link } from "../lib/router";
import { posterUrl } from "../three/kit-ui";
import { SceneFrame } from "../three/SceneFrame";

const SiteScene = lazy(() => import("../three/SiteScenes"));

export function Hero({ count }: { count: number }) {
    return (
        <header className="hero">
            <div className="hero-main">
                <h1>
                    Independent analysis
                    <br />
                    of actuators
                </h1>
                <p className="hero-sub">Ranked on the specs that decide a build.</p>
                <Link to="/actuators?view=list" className="cta-primary hero-cta">
                    Browse {count} actuators <span aria-hidden="true">→</span>
                </Link>
            </div>
            <SceneFrame
                className="x3-still hero-art"
                poster={posterUrl("home-hero")}
                wake="tap"
                eager
                title="Exploded view of a rotary actuator: driver board, housing, stator, rotor, planetary gear stage, bearing and output flange along one axis"
            >
                {(state) => <SiteScene {...state} id="home-hero" explode={1} />}
            </SceneFrame>
        </header>
    );
}
