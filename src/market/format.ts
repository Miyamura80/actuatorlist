const digits = (v: number) => (v >= 100 || Number.isInteger(v) ? 0 : v >= 10 ? 1 : 2);

function short(v: number): string {
    const [div, suffix] = v >= 1e9 ? [1e9, "B"] : v >= 1e6 ? [1e6, "M"] : [1e3, "k"];
    if (v < 1000) return String(Math.round(v));
    const n = v / div;
    return `${Number(n.toFixed(digits(n)))}${suffix}`;
}

// "$62.9B", "$290M".
export const formatUsd = (v: number): string => `$${short(v)}`;

// Our own dollar figures, to two digits: "$5.2B", "$110M".
export const roughUsd = (v: number): string => formatUsd(Number(v.toPrecision(2)));

// "603k", "1.2M".
export const formatCount = short;

// Every published digit, for tables: "$16.97B", "603,307".
export function exactUsd(v: number): string {
    const [div, suffix] = v >= 1e9 ? [1e9, "B"] : [1e6, "M"];
    return `$${Number((v / div).toFixed(4))}${suffix}`;
}
export const exactCount = (v: number): string => Math.round(v).toLocaleString("en-US");

// How many times one amount another is: "3.5", "0.86", "18".
export const formatTimes = (v: number): string => String(Number(v.toPrecision(2)));
