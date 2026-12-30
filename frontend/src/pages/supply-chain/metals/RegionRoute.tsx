import { METALS_PATH } from "../../../../../src/paths";
import { getMetalRegion } from "../../../../../src/supply-chain/metals/regions";
import { MetalRegionPage } from "./Region";

// The region page for /metals/<slug>, or null for a slug that is not a region.
export function metalRegionRoute(path: string) {
    const region = getMetalRegion(path.slice(METALS_PATH.length + 1));
    return region ? ({ menuOpen }: { menuOpen: boolean }) => <MetalRegionPage region={region} menuOpen={menuOpen} /> : null;
}
