import type { ReactNode } from "react";
import type { TierIcon } from "../../lib/columns";
import { hours, price } from "../../lib/format";
import { runtimeHours } from "../../lib/robots";
import type { Robot } from "../../types";
import { TierSwap } from "../ui/Tier";

// Price shown as a single value or a range when the product has variants.
export function priceLabel(r: Robot): string {
    if (r.price_usd == null) return r.kind === "humanoid" || r.availability === "quote_only" ? "Quote" : "–";
    if (r.price_max_usd && r.price_max_usd !== r.price_usd) {
        return `${price(r.price_usd)}–${price(r.price_max_usd)}`;
    }
    return price(r.price_usd);
}

// Mains-powered machines read "Mains"; a battery robot with no published
// figure reads as a dash, with any note shown under the stats.
export function runtimeLabel(r: Robot): string {
    if (r.power === "mains") return "Mains";
    const h = runtimeHours(r);
    return h == null ? "–" : hours(h);
}

// A figure as an icon level, uncovered on hover, tap or keyboard focus. The
// cuts are where the second, third and fourth icons light up.
export const PRICE_CUTS = [3000, 6000, 20000];
export const WEIGHT_CUTS = [10, 30, 60];
export const TORQUE_CUTS = [100, 300, 1000];
export const PAYLOAD_CUTS = [3, 5, 15];
interface LevelProps {
    icon: TierIcon;
    value: number | null;
    cuts: number[];
    raw: boolean;
    children: ReactNode;
}
export function Level({ icon, value, cuts, raw, children }: LevelProps) {
    if (raw || value == null) return children;
    return <TierSwap icon={icon} level={1 + cuts.filter((c) => value >= c).length}>{children}</TierSwap>;
}
