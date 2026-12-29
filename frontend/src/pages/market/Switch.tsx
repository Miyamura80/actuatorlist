// A row of buttons that swaps the view below it.
export function Switch<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
    return (
        <div className="ma-switch" role="group" aria-label={label}>
            {options.map((o) => (
                <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
                    {o.label}
                </button>
            ))}
        </div>
    );
}
