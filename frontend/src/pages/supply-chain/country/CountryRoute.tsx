import { LIVE_COUNTRY_PAGES } from "../../../../../src/supply-chain/country-pages";
import { CountryPage } from "./CountryPage";

// The country page for a path such as /japan, or null when none is live there.
export function countryRoute(path: string) {
    const page = LIVE_COUNTRY_PAGES.find((p) => p.path === path);
    return page ? ({ menuOpen }: { menuOpen: boolean }) => <CountryPage page={page} menuOpen={menuOpen} /> : null;
}
