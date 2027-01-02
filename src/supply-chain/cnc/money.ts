// One rounded rate per currency for the whole page, near its 2025 average.
// Using one rate for every year keeps the shape of a chart the shape of the
// orders, with no swing added by the exchange rate.
export const PER_USD = { USD: 1, JPY: 150, EUR: 0.89, KRW: 1420, CNY: 7.2 } as const;
export type Currency = keyof typeof PER_USD;

export const RATE_NOTE =
    "Converted at one rate throughout: $1 = ¥150, €0.89, ₩1,420 or CN¥7.2.";

const SIGN: Record<Currency, string> = {
    USD: "$",
    JPY: "¥",
    EUR: "€",
    KRW: "₩",
    CNY: "CN¥",
};

// Billions of a currency in US dollars.
export const toUsd = (billions: number, currency: Currency): number =>
    (billions * 1e9) / PER_USD[currency];

// "¥1,604.3B", "$142.3M": the figure as its publisher gives it.
export function nativeText(billions: number, currency: Currency): string {
    const [value, suffix] = billions < 1 ? [billions * 1000, "M"] : [billions, "B"];
    const text = Number(value.toFixed(3)).toLocaleString("en-US");
    return `${SIGN[currency]}${text}${suffix}`;
}
