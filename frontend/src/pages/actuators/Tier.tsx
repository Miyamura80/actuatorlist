import type { TierIcon } from "../../lib/columns";

// A level as four icons with the first few lit. Always sits beside its figure
// or range, which carries the meaning for assistive tech.
export function Tier({ icon, level }: { icon: TierIcon; level: number }) {
    return <i className={`ac-tier ac-i-${icon}`} data-n={level} aria-hidden="true" />;
}
