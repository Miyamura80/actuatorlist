// The /metals segmented control: one pressed button in a row.
export function Segments<T extends string | number>({ label, options, value, onChange }: {
    label: string;
    options: readonly { id: T; label: string }[];
    value: T;
    onChange: (id: T) => void;
}) {
    return (
        <div className="mt-controls">
            <div className="mt-seg" role="group" aria-label={label}>
                {options.map((o) => (
                    <button key={o.id} type="button" className={o.id === value ? "is-on" : undefined} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
