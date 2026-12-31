// The key of a link's far end: a domestic region or a country. Regions are
// prefixed because the codes overlap ("CA" is California and Canada).
export const partnerKey = (country: string, region?: string) => (region ? `r-${region}` : country);
