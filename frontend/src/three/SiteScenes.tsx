import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../../src/supply-chain/scenes/site-art";
import ExplodeCanvas from "./scene/ExplodeCanvas";
import type { FrameState } from "./SceneFrame";

const SCENES = { "home-hero": HERO_ACTUATOR, "product-concept": PRODUCT_CONCEPT };

// The two scenes outside the supply-chain pages, to look at rather than pick
// parts from. Loaded lazily, geometry and all, so the entry bundle stays free
// of the kit. Under reduced motion they stay apart instead of following the
// scroll.
export default function SiteScene({ id, explode, visible, reduced, onReady }: FrameState & { id: keyof typeof SCENES; explode: number }) {
    return <ExplodeCanvas scene={SCENES[id]} explode={reduced ? 1 : explode} instant={reduced} visible={visible} labels="selected" onReady={onReady} />;
}
