import type { SourceId } from "../sourced";
import { type Site, hq, plant } from "./types";

// Headquarters and plants for /canada, pinned to the town centre, with the
// Canadian plants of owners based elsewhere. Mine projects sit in remote
// country, so theirs are pinned to the area (`precision: "region"`).

type At = [admin1: string, lat: number, lon: number];

const head = (
    companyId: string,
    name: string,
    [admin1, lat, lon]: At,
    sources: SourceId[],
): Site =>
    hq(`${companyId}-hq`, {
        companyId,
        name: `${name} headquarters`,
        country: "CA",
        admin1,
        lat,
        lon,
        sources,
    });

const works = (
    id: string,
    companyId: string,
    name: string,
    [admin1, lat, lon]: At,
    rest: Pick<Site, "makes" | "stages" | "sources"> &
        Partial<Pick<Site, "kind" | "status" | "precision" | "capacity" | "opened">>,
): Site =>
    plant(id, {
        companyId,
        name,
        country: "CA",
        admin1,
        lat,
        lon,
        precision: "city",
        ...rest,
    });

const SASKATOON: At = ["Saskatchewan", 52.13, -106.67];
const KINGSTON: At = ["Ontario", 44.231, -76.486];
const TORONTO: At = ["Ontario", 43.653, -79.383];
const KITCHENER: At = ["Ontario", 43.45, -80.49];
const CAMBRIDGE: At = ["Ontario", 43.36, -80.314];
const STRATFORD: At = ["Ontario", 43.37, -80.982];
const MONTREAL: At = ["Quebec", 45.502, -73.567];
const VANCOUVER: At = ["British Columbia", 49.283, -123.121];

export const CANADA_SITES: Site[] = [
    // Headquarters
    head("saskatchewan-research-council", "Saskatchewan Research Council", SASKATOON, [
        "src-ree-facility",
    ]),
    head("torngat-metals", "Torngat Metals", MONTREAL, ["torngat-factsheet-2023"]),
    head("defense-metals", "Defense Metals", VANCOUVER, [
        "barchart-defense-metals-2026",
    ]),
    head("ucore", "Ucore", ["Nova Scotia", 44.73, -63.66], ["otcmarkets-ucore"]),
    head("cyclic-materials", "Cyclic Materials", TORONTO, [
        "electricautonomy-cyclic-2025",
    ]),
    head(
        "robust-gear",
        "Robust Gear",
        ["Ontario", 43.45, -79.683],
        ["gearsolutions-robust"],
    ),
    head(
        "ontario-drive-gear",
        "Ontario Drive & Gear",
        ["Ontario", 43.377, -80.71],
        ["ontariomade-odg"],
    ),
    head(
        "linamar",
        "Linamar",
        ["Ontario", 43.545, -80.248],
        ["newswire-linamar-imsystems-2021"],
    ),
    head("exonetik", "Exonetik", ["Quebec", 45.404, -71.893], ["mitacs-exonetik"]),
    head("zaber", "Zaber", VANCOUVER, ["zaber-about"]),
    head("forcen", "Forcen", TORONTO, ["robotreport-forcen-funding"]),
    head("robotiq", "Robotiq", ["Quebec", 46.803, -71.178], ["robotiq-about"]),
    head("haply-robotics", "Haply Robotics", MONTREAL, ["betakit-haply-2026"]),
    head("kinova", "Kinova", ["Quebec", 45.621, -73.838], ["kinova-about"]),
    head("mecademic", "Mecademic", MONTREAL, ["a3-mecademic-2026"]),
    head("vention", "Vention", MONTREAL, ["robotreport-vention-2026"]),
    head("clearpath", "Clearpath", KITCHENER, ["rockwell-clearpath-2023"]),
    head("axibo", "Axibo", ["Ontario", 43.464, -80.52], ["newswire-axibo-2025"]),
    head("mirsee", "Mirsee", CAMBRIDGE, ["ctv-mirsee"]),
    head("sanctuary-ai", "Sanctuary AI", VANCOUVER, ["bw-sanctuary-2026"]),
    // Rare earth plants
    works(
        "src-ree-plant",
        "saskatchewan-research-council",
        "Rare Earth Processing Facility (being commissioned)",
        SASKATOON,
        {
            kind: "refinery",
            makes: ["NdPr metal", "Dysprosium and terbium oxides (planned)"],
            stages: ["separation", "metal-alloy"],
            status: "construction",
            capacity: {
                value: 400,
                unit: "t/yr NdPr metal",
                asOf: "2024-09",
                confidence: "reported",
                sources: ["src-first-metal-2024"],
                note: "Design output. The plant is being commissioned in stages: first commercial output is planned for early 2027 and full operation during 2027.",
            },
            sources: ["src-ree-facility", "realloys-src-progress-2026"],
        },
    ),
    works("cyclic-hub100", "cyclic-materials", "Hub100 demonstration plant", KINGSTON, {
        kind: "refinery",
        makes: ["Recycled mixed rare earth oxide"],
        stages: ["separation"],
        capacity: {
            value: 100,
            unit: "t/yr magnet material",
            asOf: "2024-06",
            confidence: "reported",
            sources: ["bw-cyclic-hub100-2024"],
            note: "Design capacity: magnet material processed, not oxide output.",
        },
        opened: {
            value: 2024,
            unit: "year",
            asOf: "2024-06",
            confidence: "reported",
            sources: ["bw-cyclic-hub100-2024"],
        },
        sources: ["bw-cyclic-hub100-2024"],
    }),
    works(
        "cyclic-kingston-centre",
        "cyclic-materials",
        "Kingston Centre of Excellence",
        KINGSTON,
        {
            kind: "refinery",
            makes: ["Recycled mixed rare earth oxide"],
            stages: ["separation"],
            status: "construction",
            capacity: {
                value: 500,
                unit: "t/yr magnet feedstock",
                asOf: "2025-06",
                confidence: "reported",
                sources: ["electricautonomy-cyclic-2025"],
                note: "Planned capacity; no source was found saying the plant has started.",
            },
            sources: ["electricautonomy-cyclic-2025"],
        },
    ),
    works("ucore-kingston", "ucore", "RapidSX demonstration plant", KINGSTON, {
        kind: "rnd",
        makes: ["Separated rare earth samples"],
        stages: ["separation"],
        sources: ["miningweekly-ucore-ndpr-2026", "ree-ucore-kingston"],
    }),
    works(
        "geomega-saint-bruno",
        "geomega",
        "Magnet recycling demonstration plant",
        ["Quebec", 45.52, -73.35],
        {
            kind: "refinery",
            makes: ["Recycled rare earth oxides (planned)"],
            stages: ["separation"],
            status: "construction",
            sources: ["nasdaq-geomega-2026"],
        },
    ),
    works(
        "torngat-sept-iles",
        "torngat-metals",
        "Sept-Îles separation plant",
        ["Quebec", 50.21, -66.38],
        {
            kind: "refinery",
            makes: ["Separated rare earth oxides (planned)"],
            stages: ["separation"],
            status: "announced",
            sources: ["miningweekly-strange-lake-2026", "edc-torngat"],
        },
    ),
    // Mine projects
    works(
        "torngat-strange-lake",
        "torngat-metals",
        "Strange Lake project",
        ["Quebec", 56.3, -64.2],
        {
            kind: "mine",
            precision: "region",
            makes: ["Heavy rare earth concentrate (planned)"],
            stages: ["mining"],
            status: "announced",
            sources: ["miningweekly-strange-lake-2026"],
        },
    ),
    works(
        "defense-wicheeda",
        "defense-metals",
        "Wicheeda project",
        ["British Columbia", 54.5, -122.1],
        {
            kind: "mine",
            precision: "region",
            makes: ["Rare earth concentrate (planned)"],
            stages: ["mining"],
            status: "announced",
            sources: ["miningweekly-wicheeda-2026", "barchart-defense-metals-2026"],
        },
    ),
    works(
        "vital-nechalacho",
        "vital-metals",
        "Nechalacho, Tardiff deposit",
        ["Northwest Territories", 62.1, -112.6],
        {
            kind: "mine",
            precision: "region",
            makes: ["Rare earth concentrate (planned)"],
            stages: ["mining"],
            status: "announced",
            sources: ["miningnewsnorth-tardiff-2026", "asx-vital-2026"],
        },
    ),
    // Parts and robots
    works(
        "schaeffler-stratford-auto",
        "schaeffler",
        "Stratford bearing plant",
        STRATFORD,
        {
            makes: ["Automotive bearings"],
            stages: ["bearing"],
            sources: ["ero-schaeffler-auto-2025"],
        },
    ),
    works(
        "schaeffler-stratford-aero",
        "schaeffler",
        "Stratford aerospace bearing plant",
        STRATFORD,
        {
            makes: ["Aerospace bearings"],
            stages: ["bearing"],
            sources: ["ero-schaeffler-aero"],
        },
    ),
    works(
        "moog-dartmouth",
        "moog",
        "Moog Focal, Dartmouth",
        ["Nova Scotia", 44.671, -63.577],
        {
            makes: ["Slip rings", "Fibre optic rotary joints"],
            stages: ["electronics"],
            sources: ["moog-focal-2021"],
        },
    ),
    works("otto-kitchener", "clearpath", "OTTO mobile robot plant", KITCHENER, {
        makes: ["Mobile factory robots"],
        stages: ["robot"],
        sources: ["rockwell-otto-milwaukee-2025"],
    }),
    works(
        "toyota-woodstock",
        "toyota-motor",
        "Toyota Woodstock plant (Digit user)",
        ["Ontario", 43.13, -80.747],
        {
            makes: ["Cars"],
            stages: [],
            sources: ["agility-toyota-2026", "techcrunch-toyota-digit-2026"],
        },
    ),
    // Partners abroad reached by a Canadian link
    hq("realloys-euclid", {
        companyId: "realloys",
        name: "REalloys headquarters",
        country: "US",
        admin1: "Ohio",
        lat: 41.593,
        lon: -81.527,
        sources: ["realloys-src-progress-2026"],
    }),
    hq("imsystems-delft", {
        companyId: "imsystems",
        name: "IMSystems headquarters",
        country: "NL",
        admin1: "South Holland",
        lat: 52.0,
        lon: 4.37,
        sources: ["yesdelft-imsystems"],
    }),
];
