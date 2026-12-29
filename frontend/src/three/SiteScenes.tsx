import { HERO_ACTUATOR, PRODUCT_CONCEPT } from "../../../src/supply-chain/scenes/site-art";
import ExplodeCanvas from "./scene/ExplodeCanvas";

// The two scenes outside the supply-chain pages. Loaded lazily, geometry and
// all, so the entry bundle stays free of the kit.
export default function SiteScene({ id, explode, visible, instant }: {
    id: "home-hero" | "product-concept";
    explode: number;
    visible: boolean;
    instant: boolean;
}) {
    return (
        <ExplodeCanvas
            scene={id === "home-hero" ? HERO_ACTUATOR : PRODUCT_CONCEPT}
            look="studio"
            explode={explode}
            instant={instant}
            visible={visible}
            selectedId={null}
            hoverId={null}
            labels="selected"
            onSelect={() => {}}
            onHover={() => {}}
        />
    );
}
