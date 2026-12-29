import { type ReactNode, useState } from "react";
import type { TierIcon } from "../../lib/columns";
import "./tier.css";

interface Props {
    icon: TierIcon;
    level: number;
}

// A level as four icons with the first few lit. Always sits beside its figure
// or range, which carries the meaning for assistive tech.
export function Tier({ icon, level }: Props) {
    return <i className={`tier tier-${icon}`} data-n={level} aria-hidden="true" />;
}

// The level first, its figure on hover, tap or keyboard focus. Screen readers
// always get the figure.
export function TierSwap({ icon, level, children }: Props & { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
        <button type="button" className="tier-swap" aria-pressed={open} onClick={() => setOpen(!open)}>
            <Tier icon={icon} level={level} />
            <span>{children}</span>
        </button>
    );
}
