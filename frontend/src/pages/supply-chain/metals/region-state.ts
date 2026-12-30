import type { Site } from "../../../../../src/supply-chain/sites";
import { METAL_STAGES, type MetalStage } from "../../../../../src/supply-chain/metals/stage-shares";

// /metals/<region> keeps its view in the URL so it can be linked:
// ?stage=magnet&metal=dy&status=operating&site=vulcan-benson

export const REGION_METAL_IDS = ["nd", "dy", "co"] as const;
export type RegionMetalId = (typeof REGION_METAL_IDS)[number];

export const SITE_STATUS_FILTERS = ["any", "operating", "building", "planned"] as const;
export type SiteStatusFilter = (typeof SITE_STATUS_FILTERS)[number];

export interface RegionState {
    stage: MetalStage | "all";
    metal: RegionMetalId;
    status: SiteStatusFilter;
    // The site picked on the map or in the list.
    site: string | null;
}

export const DEFAULT_REGION_STATE: RegionState = { stage: "all", metal: "nd", status: "any", site: null };

const pick = <T extends string>(all: readonly T[], v: string | null, fallback: T): T =>
    (all as readonly string[]).includes(v ?? "") ? (v as T) : fallback;

export function readRegionState(search: string): RegionState {
    const q = new URLSearchParams(search);
    return {
        stage: pick(["all", ...METAL_STAGES] as const, q.get("stage"), "all"),
        metal: pick(REGION_METAL_IDS, q.get("metal"), "nd"),
        status: pick(SITE_STATUS_FILTERS, q.get("status"), "any"),
        site: q.get("site"),
    };
}

// Defaults stay out of the URL; unrelated params are kept.
export function writeRegionState(search: string, s: RegionState): string {
    const q = new URLSearchParams(search);
    for (const key of ["stage", "metal", "status", "site"]) q.delete(key);
    if (s.stage !== "all") q.set("stage", s.stage);
    if (s.metal !== "nd") q.set("metal", s.metal);
    if (s.status !== "any") q.set("status", s.status);
    if (s.site) q.set("site", s.site);
    const out = q.toString();
    return out ? `?${out}` : "";
}

// The site statuses each filter keeps. A site with no status recorded is
// counted as operating, as the site list shows it.
export function statusMatches(filter: SiteStatusFilter, status: Site["status"]): boolean {
    switch (filter) {
        case "any":
            return true;
        case "operating":
            return (status ?? "operating") === "operating";
        case "building":
            return status === "construction";
        case "planned":
            return status === "announced";
    }
}
