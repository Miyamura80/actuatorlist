// Sources behind /metals/startups (./startups.ts). Every figure was read
// through search results, so none carries an accessed date.

// Structural copy of SourceRef: importing the type from ../sources would make
// an import cycle, since ../sources spreads this list into SOURCES.
interface StartupSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    kind: "press" | "filing";
    reuse: "open" | "facts";
}

function found(
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: StartupSource["kind"],
    reuse: StartupSource["reuse"],
): StartupSource {
    return { id, publisher, title, url, kind, reuse };
}

export const METAL_STARTUP_SOURCES: StartupSource[] = [
    found(
        "axios-vulcan-series-a-2025",
        "Axios",
        "Vulcan Elements raises $65 million to onshore rare earth magnets",
        "https://www.axios.com/2025/08/11/vulcan-elements-rare-earth-magnets-drones",
        "press",
        "facts",
    ),
    found(
        "citybiz-noveon-series-b-2023",
        "citybiz",
        "Noveon Magnetics closes $75 million Series B funding",
        "https://www.citybiz.co/article/417233/noveon-magnetics-closes-75-million-series-b-funding/",
        "press",
        "facts",
    ),
    found(
        "newswire-noveon-series-c-2026",
        "Noveon Magnetics",
        "Noveon Magnetics completes $215 million Series C to expand U.S. rare earth magnet manufacturing capacity",
        "https://www.newswire.ca/news-releases/noveon-magnetics-completes-215-million-series-c-to-expand-u-s-rare-earth-magnet-manufacturing-capacity-804702559.html",
        "press",
        "facts",
    ),
    found(
        "bw-niron-2021",
        "Niron Magnetics",
        "Niron Magnetics raises $21.3M to commercialize rare earth free magnets",
        "https://www.businesswire.com/news/home/20210729005344/en/Niron-Magnetics-Raises-21.3M-to-Commercialize-Rare-Earth-Free-Magnets-for-a-More-Sustainable-Electric-Economy",
        "press",
        "facts",
    ),
    found(
        "bw-niron-2023",
        "Niron Magnetics",
        "Niron Magnetics secures $33M from leading automotive manufacturers",
        "https://www.businesswire.com/news/home/20231108461059/en/Niron-Magnetics-Secures-33M-from-Leading-Automotive-Manufacturers-to-Meet-Growing-Demand-for-Rare-Earth-Free-Magnets",
        "press",
        "facts",
    ),
    found(
        "niron-samsung-2024",
        "Niron Magnetics",
        "Niron Magnetics secures funding from Samsung Ventures, Allison Transmission and Magna",
        "https://nironmagnetics.com/niron-magnetics-secures-funding-from-samsung-ventures-allison-transmission-and-magna-to-accelerate-production-of-rare-earth-free-magnets/",
        "press",
        "facts",
    ),
    found(
        "bw-phoenix-series-b3-2026",
        "Phoenix Tailings",
        "Phoenix Tailings closes $40.2 million B-3 round, bringing Series B to $116.6 million",
        "https://www.businesswire.com/news/home/20260219710465/en",
        "press",
        "facts",
    ),
    found(
        "bw-cyclic-series-c-2026",
        "Cyclic Materials",
        "Cyclic Materials secures USD $75M Series C funding",
        "https://www.businesswire.com/news/home/20260123519008/en",
        "press",
        "facts",
    ),
    found(
        "techmet-reetec-2022",
        "TechMet",
        "REEtec raises EUR 115 million for first industrial rare earth plant",
        "https://www.techmet.com/media/lbqet0s3/reetec-press-release.pdf",
        "press",
        "facts",
    ),
    found(
        "siliconcanals-magreesource-2025",
        "Silicon Canals",
        "MagREEsource secures €23M",
        "https://siliconcanals.com/magreesource-secures-23m/",
        "press",
        "facts",
    ),
    found(
        "fastmarkets-caremag-2025",
        "Fastmarkets",
        "Caremag raises €216 million to build rare earths plant in France",
        "https://fastmarkets.com/insights/caremag-raises-216-million-to-build-rare-earths-plant-in-france",
        "press",
        "facts",
    ),
    found(
        "prn-nth-cycle-series-a-2022",
        "Nth Cycle",
        "Nth Cycle secures $12.5 million in Series A financing",
        "https://www.prnewswire.com/news-releases/nth-cycle-secures-12-5-million-in-series-a-financing-to-scale-clean-critical-mineral-recycling--mining-technology-301482543.html",
        "press",
        "facts",
    ),
    found(
        "ornl-nth-cycle-series-b",
        "ORNL Innovation Crossroads",
        "Nth Cycle closes $44 million in Series B and non-dilutive financing",
        "https://innovationcrossroads.ornl.gov/?p=1109",
        "press",
        "facts",
    ),
    found(
        "rr-reecycle-dod-2025",
        "Resource Recycling",
        "Rare earth processor lands $5.1M in defense funds",
        "https://resource-recycling.com/e-scrap/2025/01/30/rare-earth-processor-lands-5-1m-in-defense-funds/",
        "press",
        "facts",
    ),
    found(
        "bw-hertha-series-a-2026",
        "Hertha Metals",
        "Hertha Metals secures $133.65M Series A to produce high-purity iron for domestic rare-earth magnets",
        "https://www.businesswire.com/news/home/20260929199684/en/Hertha-Metals-Secures-%24133.65M-Series-A-to-Produce-High-Purity-Iron-for-Domestic-Rare-Earth-Magnets",
        "press",
        "facts",
    ),
    found(
        "sec-nth-cycle-8k-closing-2026",
        "SEC EDGAR",
        "Nth Cycle Holdings, Inc., Form 8-K (completion of the Kensington Capital Acquisition Corp. VI business combination)",
        "https://www.sec.gov/Archives/edgar/data/0002102713/000119312526491060/nth-20261202.htm",
        "filing",
        "open",
    ),
    found(
        "kitco-phoenix-bmw-yamaha-2024",
        "Kitco (Reuters)",
        "BMW, Yamaha Motor back US rare earths startup Phoenix Tailings",
        "https://www.kitco.com/news/off-the-wire/2024-12-31/bmw-yamaha-motor-back-us-rare-earths-startup-phoenix-tailings",
        "press",
        "facts",
    ),
    found(
        "kitco-phoenix-sumitomo-2025",
        "Kitco (Reuters)",
        "Sumitomo, Builders Vision back US rare earths startup Phoenix Tailings",
        "https://www.kitco.com/news/off-the-wire/2025-05-01/sumitomo-builders-vision-back-us-rare-earths-startup-phoenix-tailings",
        "press",
        "facts",
    ),
    found(
        "foley-phoenix-envisioning-2025",
        "Foley & Lardner",
        "Foley represents Envisioning Partners as co-lead investor in Series B round for Phoenix Tailings",
        "https://www.foley.com/news/2025/05/foley-represents-envisioning-partners-as-co-lead-investor-in-series-b-round-for-phoenix-tailings/",
        "press",
        "facts",
    ),
    found(
        "bw-cyclic-series-b-2024",
        "Cyclic Materials",
        "Cyclic Materials secures USD 53M Series B funding",
        "https://www.businesswire.com/news/home/20240925684235/en",
        "press",
        "facts",
    ),
    found(
        "esgtoday-niron-gm-stellantis",
        "ESG Today",
        "GM, Stellantis invest in sustainable EV magnet startup Niron Magnetics",
        "https://www.esgtoday.com/gm-stellantis-invest-in-sustainable-ev-magnet-startup-niron-magnetics/",
        "press",
        "facts",
    ),
    found(
        "mining-usar-carester-stake-2026",
        "MINING.COM (Reuters)",
        "USA Rare Earth seals deal to buy stake in French processor Carester",
        "https://www.mining.com/web/usa-rare-earth-seals-deal-to-buy-stake-in-french-processor-carester/",
        "press",
        "facts",
    ),
    found(
        "sec-usar-10q-q3-2026",
        "SEC EDGAR",
        "USA Rare Earth, Inc., Form 10-Q for the quarter ended September 30, 2026",
        "https://www.sec.gov/Archives/edgar/data/0001970622/000197062226000072/usar-20260930.htm",
        "filing",
        "open",
    ),
    found(
        "bw-phoenix-series-b2-2025",
        "Phoenix Tailings",
        "Phoenix Tailings closes on additional $33M in funding from strategic investors, bringing the round up to $76M",
        "https://www.businesswire.com/news/home/20250430735778/en",
        "press",
        "facts",
    ),
    found(
        "bw-cyclic-growth-2026",
        "Cyclic Materials",
        "Cyclic Materials announces USD $75 million strategic growth financing to scale U.S. rare earth production",
        "https://www.businesswire.com/news/home/20260827518259/en",
        "press",
        "facts",
    ),
];
