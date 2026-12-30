import type { ReactNode } from "react";

interface Props {
    label: string;
    // The two choices; the second is the one that is on when `on` is true.
    options: [string, string];
    // Drawn in place of the words, which then show on hover and focus.
    icons?: [ReactNode, ReactNode];
    on: boolean;
    onChange: (on: boolean) => void;
}

export function Switch({ label, options, icons, on, onChange }: Props) {
    return (
        <div className="drawer-mode" role="group" aria-label={label}>
            {options.map((o, i) => (
                <button type="button" key={o} aria-pressed={on === (i === 1)} onClick={() => onChange(i === 1)}>
                    {icons ? (
                        <>
                            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">{icons[i]}</svg>
                            <span className="robot-view-tip">{o}</span>
                        </>
                    ) : o}
                </button>
            ))}
        </div>
    );
}

// Icon levels or figures, for a page and the panel over it.
export function SpecSwitch({ raw, onRaw }: { raw: boolean; onRaw: (raw: boolean) => void }) {
    return <Switch label="Show specs as" options={["Icons", "Numbers"]} on={raw} onChange={onRaw} />;
}
