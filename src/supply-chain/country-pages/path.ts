import type { Admin1Country } from "../map";

// The country page routes, apart from the registry behind them, so the header
// menu on every page does not bundle it.

export const COUNTRY_SLUGS = [
    "japan",
    "china",
    "korea",
    "us",
    "germany",
    "switzerland",
    "uk",
    "taiwan",
    "canada",
    "france",
    "italy",
] as const;
export type CountrySlug = (typeof COUNTRY_SLUGS)[number];

export const COUNTRY_OF: Record<CountrySlug, Admin1Country> = {
    japan: "JP",
    china: "CN",
    korea: "KR",
    us: "US",
    germany: "DE",
    switzerland: "CH",
    uk: "GB",
    taiwan: "TW",
    canada: "CA",
    france: "FR",
    italy: "IT",
};

export const countryPath = (slug: CountrySlug) => `/${slug}`;

// The countries that pass the coverage gate, in menu order, with their page's
// name. Written out here because the gate reads the whole registry;
// tests/supply-chain/country-pages.test.ts fails when the two disagree.
export const LIVE_COUNTRIES: readonly { slug: CountrySlug; name: string }[] = [
    { slug: "japan", name: "Japan" },
    { slug: "china", name: "China" },
    { slug: "korea", name: "South Korea" },
    { slug: "us", name: "United States" },
    { slug: "germany", name: "Germany" },
    { slug: "switzerland", name: "Switzerland" },
    { slug: "uk", name: "United Kingdom" },
    { slug: "taiwan", name: "Taiwan" },
    { slug: "canada", name: "Canada" },
    { slug: "france", name: "France" },
    { slug: "italy", name: "Italy" },
];

export const LIVE_COUNTRY_PATHS: readonly string[] = LIVE_COUNTRIES.map((c) =>
    countryPath(c.slug),
);
