// Dollars as this page writes them: cents below ten dollars, whole dollars
// above. `approx` puts the "~" that marks an estimate everywhere on the site.
export function dollars(n: number, approx = false): string {
    const digits = n < 9.995 ? 2 : 0;
    return `${approx ? "~" : ""}$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export const percent = (n: number) => `${Math.round(n * 100)}%`;
