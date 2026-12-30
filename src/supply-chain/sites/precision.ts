import { type Site, hq } from "./types";

// Headquarters of the precision chain makers added for
// /manufacturing?chain=precision, pinned to their home city. Rollvis's and
// GSA's towns are not confirmed by a cited source, so both are pinned to
// Switzerland as a region.

export const PRECISION_SITES: Site[] = [
    hq("rollvis-switzerland", {
        companyId: "rollvis",
        name: "Rollvis headquarters, Plan-les-Ouates",
        country: "CH",
        admin1: "Geneva",
        lat: 46.168,
        lon: 6.112,
        sources: ["dw-rollvis", "kompass-rollvis"],
    }),
    hq("gsa-switzerland", {
        companyId: "gsa",
        name: "GSA headquarters, Feldbrunnen",
        country: "CH",
        admin1: "Solothurn",
        lat: 47.222,
        lon: 7.556,
        sources: ["kompass-gsa", "ip-gsa-screws"],
    }),
    hq("ewellix-gothenburg", {
        companyId: "ewellix",
        name: "Ewellix headquarters",
        country: "SE",
        admin1: "Västra Götaland",
        lat: 57.71,
        lon: 11.97,
        sources: ["schaeffler-ewellix-purchase"],
    }),
    hq("skf-gothenburg", {
        companyId: "skf",
        name: "SKF headquarters",
        country: "SE",
        admin1: "Västra Götaland",
        lat: 57.72,
        lon: 11.94,
        sources: ["morningstar-skf-profile"],
    }),
    hq("renishaw-wotton", {
        companyId: "renishaw",
        name: "Renishaw headquarters",
        country: "GB",
        admin1: "South West",
        lat: 51.64,
        lon: -2.35,
        sources: ["renishaw-resa30"],
    }),
    hq("rls-komenda", {
        companyId: "rls",
        name: "RLS headquarters",
        country: "SI",
        lat: 46.2,
        lon: 14.54,
        sources: ["rls-aksim-2"],
    }),
    hq("heidenhain-traunreut", {
        companyId: "heidenhain",
        name: "HEIDENHAIN headquarters",
        country: "DE",
        admin1: "Bavaria",
        lat: 47.96,
        lon: 12.59,
        sources: ["heidenhain-general-catalog"],
    }),
    hq("ichaus-bodenheim", {
        companyId: "ic-haus",
        name: "iC-Haus headquarters",
        country: "DE",
        admin1: "Rhineland-Palatinate",
        lat: 49.93,
        lon: 8.32,
        sources: ["ichaus-tw8"],
    }),
];
