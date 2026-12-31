import type { SourceReuse } from "../../reuse";

// Sources behind the /france dataset: company sites for headquarters and plants,
// trade press for deals and status. Most were read from search results only, so
// just the opened ones carry an `accessed` date (see SourceRef in ../../sources).

// Structural copy of SourceRef: importing the type from ../../sources would make
// an import cycle, since ../../sources spreads this list into SOURCES.
type Kind =
    | "government"
    | "filing"
    | "industry-report"
    | "press"
    | "company-site"
    | "reference";

interface FranceSource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    kind: Kind;
    reuse: SourceReuse;
    accessed?: string;
}

function src(
    id: string,
    publisher: string,
    title: string,
    url: string,
    kind: Kind,
    reuse: SourceReuse = "facts",
): FranceSource {
    return { id, publisher, title, url, kind, reuse };
}

// Pages opened and read on the date below; the rest were seen only in search.
const OPENED: ReadonlySet<string> = new Set(["maxon-reachy-2"]);

export const FRANCE_SOURCES: FranceSource[] = [
    src(
        "usar-carester-definitive-2026",
        "USA Rare Earth",
        "USA Rare Earth enters definitive agreements for strategic investment in Carester",
        "https://usare.gcs-web.com/news-releases/news-release-details/usa-rare-earth-enters-definitive-agreements-strategic-investment",
        "company-site",
    ),
    src(
        "usar-q3-2026-release",
        "USA Rare Earth",
        "Third quarter 2026 financial results",
        "https://investors.usare.com/news-releases/news-release-details/usa-rare-earth-reports-third-quarter-2026-financial-results",
        "company-site",
    ),
    src(
        "redimin-caremag-2026",
        "REDIMIN",
        "Caremag plans rare earth oxides in France from used magnets and concentrates",
        "https://www.redimin.cl/caremag-preve-producir-oxidos-de-tierras-raras-en-francia-con-imanes-usados-y-concentrados-mineros",
        "press",
    ),
    src(
        "mining-lcm-lacq-2026",
        "MINING.COM",
        "USA Rare Earth to build plant in France with government backing",
        "https://www.mining.com/usa-rare-earth-to-build-plant-in-france-with-govt-backing/",
        "press",
    ),
    src(
        "aap-bre-carester-2025",
        "AAP (GlobeNewswire)",
        "Brazilian Rare Earths and Carester offtake agreement",
        "https://www.aap.com.au/aapreleases/globenewswire9542776/",
        "press",
    ),
    src(
        "argus-lindian-carester-2026",
        "Argus Media",
        "Australia's Lindian, France's Carester sign RE deal",
        "https://www.argusmedia.com/en/news-and-insights/latest-market-news/2873040-australia-s-lindian-france-s-carester-sign-re-deal",
        "press",
    ),
    src(
        "miningweekly-lindian-carester-2026",
        "Mining Weekly",
        "Lindian signs technical services and offtake agreements with Carester",
        "https://www.miningweekly.com/article/rare-earths-producer-lindian-inks-tech-services-offtake-agreements-with-refiner-carester-2026-09-03",
        "press",
    ),
    src(
        "smm-solvay-larochelle-2026",
        "SMM",
        "Solvay invests in rare earth separation at French plant, aims for autumn production start",
        "https://news.metal.com/en/newscontent/104033813-solvay-invests-€20m-in-rare-earth-separation-at-french-plant-aims-for-autumn-production-start",
        "press",
    ),
    src(
        "solvay-noveon-2025",
        "Solvay",
        "Noveon and Solvay partnership on light and heavy rare earth supply",
        "https://www.solvay.com/en/press-release/noveon-and-solvay-forge-partnership-light-heavy-rare-earth-materials-supply",
        "company-site",
    ),
    src(
        "solvay-viridis-2026",
        "Solvay",
        "Solvay and Viridis sign long-term rare earth supply agreement",
        "https://www.solvay.com/en/press-release/solvay-and-viridis-sign-long-term-agreement-rare-earth-materials-supply",
        "company-site",
    ),
    src(
        "miningtech-viridis-solvay-2026",
        "Mining Technology",
        "Viridis rare earths supply contract with Solvay",
        "https://www.mining-technology.com/news/viridis-rare-earths-supply-contract-solvay/",
        "press",
    ),
    src(
        "kalkine-viridis-office-2026",
        "Kalkine Media",
        "Viridis relocates its registered office to Western Australia",
        "https://kalkine.com.au/news/announcements/viridis-mining-and-minerals-relocates-principal-place-of-business-and-registered-office-to-western-australia",
        "press",
    ),
    src(
        "solvay-cyclic-2024",
        "Solvay",
        "Solvay and Cyclic Materials sign supply agreement for recycled mixed rare earth oxide",
        "https://www.solvay.com/en/press-release/solvay-and-cyclic-materials-sign-supply-agreement-recycled-mixed-rare-earth-oxide",
        "company-site",
    ),
    src(
        "magnetics-magreesource-2024",
        "Magnetics Magazine",
        "MagREEsource opens its first magnet plant in Noyarey",
        "https://magneticsmag.com/magreesource-inaugurates-its-first-permanent-magnet-manufacturing-facility-in-noyarey-isere-france/",
        "press",
    ),
    src(
        "magnetics-magreesource-2025",
        "Magnetics Magazine",
        "MagREEsource expands recycled magnets factory in France",
        "https://magneticsmag.com/magreesource-expands-recycled-magnets-factory-in-france/",
        "press",
    ),
    src(
        "orano-cea-magnets-2025",
        "Orano",
        "Orano and CEA launch a pilot line for recycling and making permanent magnets",
        "https://www.orano.group/en/news/news-group/2025/september/orano-and-cea-launch-a-new-pilot-line-unique-in-europe-for-recycling-and-manufacturing-rare-earth-based-permanent-magnets",
        "company-site",
    ),
    src(
        "orano-marcoule-2026",
        "Orano",
        "Orano wins contract to operate two facilities at Marcoule",
        "https://www.orano.group/en/news/news-group/2026/july/orano-wins-contract-to-operate-two-key-facilities-at-the-cea-marcoule-site",
        "company-site",
    ),
    src(
        "electrive-renault-e7a-2026",
        "electrive",
        "Renault confirms China-sourced components for the E7A motor",
        "https://www.electrive.com/2026/02/05/renault-confirms-use-of-china-sourced-components-for-e7a-electric-motor/",
        "press",
    ),
    src(
        "euronext-ampere-st-2024",
        "Euronext",
        "Ampere and STMicroelectronics collaborate on the powerbox",
        "https://live.euronext.com/en/products/equities/company-news/2024-12-03-ampere-and-stmicroelectronics-collaborate-powerbox-long",
        "press",
    ),
    src(
        "st-france",
        "STMicroelectronics",
        "ST in France",
        "https://www.st.com/content/st_com/en/about/who-we-are/st-in-france.html",
        "company-site",
    ),
    src(
        "st-programs",
        "STMicroelectronics",
        "Our strategic manufacturing programs",
        "https://www.st.com/content/st_com/en/about/manufacturing-at-st/our-strategic-programs.html",
        "company-site",
    ),
    src(
        "stellantis-tremery-2022",
        "Stellantis",
        "Electric motor production ramps up in France",
        "https://www.stellantis.com/en/news/press-releases/2022/december/electric-motors-production-ramp-up-to-reach-more-than-1-million-in-france-by-2024",
        "company-site",
    ),
    src(
        "jde-emotors-2025",
        "Le Journal des Entreprises",
        "Emotors keeps two more motor lines in reserve at Trémery",
        "https://www.lejournaldesentreprises.com/article/tremery-emotors-garde-dans-les-cartons-deux-lignes-supplementaires-de-production-de-moteurs-2120626",
        "press",
    ),
    src(
        "nidec-ls-sso",
        "Nidec Leroy-Somer",
        "Saint-Symphorien-d'Ozon factory",
        "https://www.nidec.com/en/nidec-leroysomer/corporate/network/factory/sso_p/",
        "company-site",
    ),
    src(
        "nidec-ls-chateauneuf",
        "Nidec",
        "Bertrand Polico factory",
        "https://www.nidec.com/en/corporate/network/factory/ls_bertrand_polico_p/",
        "company-site",
    ),
    src(
        "crouzet-dc-motors",
        "Crouzet",
        "DC motors",
        "https://www.crouzet.com/products/dc-motors",
        "company-site",
    ),
    src(
        "mesinfos-crouzet",
        "mesinfos",
        "Crouzet, part of Innovista Sensors, opens its new site",
        "https://mesinfos.fr/26000-valence/actu-crouzet-groupe-innovista-sensors-inaugure-son-nouveau-site-246865.html",
        "press",
    ),
    src(
        "cedrat-actuator-2026",
        "Cedrat Technologies",
        "ACTUATOR 2026",
        "https://cedrat-technologies.com/actuator-2026",
        "company-site",
    ),
    src(
        "ec-cedrat",
        "European Commission",
        "Cedrat Technologies technology centre profile",
        "https://monitor-industrial-ecosystems.ec.europa.eu/technology-centre/cedrat-technologies",
        "government",
    ),
    src(
        "sew-usocome-2025",
        "SEW-USOCOME",
        "Press kit 2025",
        "https://media.sew-eurodrive.com/sew_fr/media/sew-usocome/actualite/presse/2026-2/dossier-de-presse-2025-sew-usocome.pdf",
        "company-site",
    ),
    src(
        "ewellix-brochure",
        "Ewellix",
        "Company brochure",
        "https://medialibrary.ewellix.com/asset/19260",
        "company-site",
    ),
    src(
        "schaeffler-chambery-job",
        "Schaeffler",
        "Plant manager, Chambéry",
        "https://jobs.schaeffler.com/job/Chambery-Plant-Manager-73024/1405858833/",
        "company-site",
    ),
    src(
        "evertiq-schaeffler-2026",
        "Evertiq",
        "Schaeffler to cut 3,460 jobs in Europe and close four German sites",
        "https://evertiq.com/news/2026-11-03-schaeffler-to-cut-3460-jobs-in-europe-and-close-four-german-sites",
        "press",
    ),
    src(
        "argus-auto-schaeffler-france",
        "L'Argus",
        "Schaeffler France's contrarian bet",
        "https://www.largus.fr/pros/actualite-automobile/le-pari-inverse-de-schaeffler-france-3297380.html",
        "press",
    ),
    src(
        "georisques-skf-2025",
        "Géorisques",
        "Inspection record, SKF France, Saint-Cyr-sur-Loire",
        "https://www.georisques.gouv.fr/webappReport/ws/installations/inspection/OOlvnPmBSoWnIyfhu9H2f5HhaQ1GZnSP",
        "government",
    ),
    src(
        "j2rauto-skf",
        "J2R Auto",
        "SKF marks its 500 millionth suspension bearing",
        "https://j2rauto.com/rechange/skf-fete-la-500-millionieme-butee-de-suspension-macpherson",
        "press",
    ),
    src(
        "spglobal-skf-avallon",
        "S&P Global Mobility",
        "SKF announces plans to close Avallon bearing plant in France",
        "https://autotechinsight.spglobal.com/news/5258001/skf-announces-plans-to-close-avallon-bearing-plant-in-france",
        "press",
    ),
    src(
        "ntn-seynod",
        "NTN Europe",
        "Electromobility bearings at Seynod",
        "https://www.ntn-snr.com/seynario-p-industry-electromobility",
        "company-site",
    ),
    src(
        "ntn-aerospace-plan",
        "NTN Europe",
        "NTN Europe aerospace investment plan",
        "https://ntn-snr.com/ntn-europe-aerospace-investment-plan",
        "company-site",
    ),
    src(
        "thk-europe-plants",
        "THK",
        "Production bases",
        "https://www.thk.com/eu/en/company/domestic_production_base",
        "company-site",
    ),
    src(
        "timken-colmar",
        "Timken",
        "Colmar plant IATF 16949 certificate",
        "https://timken.com/resources/colmar-iatf",
        "company-site",
    ),
    src(
        "directindustry-redex",
        "DirectIndustry",
        "REDEX planetary gearboxes",
        "https://www.directindustry.com/prod/redex-group/product-8191-2530797.html",
        "reference",
    ),
    src(
        "xerfi-redex",
        "Xerfi",
        "REDEX company profile",
        "https://www.xerfi.com/etudes-par-entreprise/redex_775738115",
        "reference",
    ),
    src(
        "renault-wandercraft-2025",
        "Renault Group (GlobeNewswire)",
        "Renault Group finalises a strategic partnership with Wandercraft",
        "https://www.globenewswire.com/news-release/2025/06/06/3094892/0/en/Renault-Group-finalises-a-strategic-partnership-with-Wandercraft-a-leader-in-next-generation-robotics.html",
        "press",
    ),
    src(
        "intelligentcio-wandercraft-2026",
        "Intelligent CIO",
        "Wandercraft targets humanoid leadership with 350 robots planned for Renault",
        "https://www.intelligentcio.com/eu/2026/10/20/wandercraft-targets-global-humanoid-robotics-leadership-with-350-robots-planned-for-renault/",
        "press",
    ),
    src(
        "staubli-france",
        "Stäubli",
        "Stäubli France",
        "https://www.staubli.com/cz/en/about-us/our-business-units/staubli-france.html",
        "company-site",
    ),
    src(
        "staubli-robotics-production",
        "Stäubli Robotics",
        "Sustainable production",
        "https://www.staubli.com/content/dam/robotics/Staubli-Robotics-Division/Sustainable%20production-EN.pdf",
        "company-site",
    ),
    src(
        "maxon-reachy-2",
        "maxon",
        "Reachy 2, the open-source humanoid robot",
        "https://www.maxongroup.com/en-us/knowledge-and-support/blog/reachy-2-the-open-source-humanoid-robot-257768",
        "company-site",
    ),
    src(
        "hf-pollen-2025",
        "Hugging Face",
        "Hugging Face to sell open-source robots after the Pollen Robotics acquisition",
        "https://huggingface.co/blog/hugging-face-pollen-robotics-acquisition",
        "company-site",
    ),
    src(
        "niryo-actuators",
        "Niryo",
        "Actuators",
        "https://niryo.com/product/actuators/",
        "company-site",
    ),
    src(
        "global-industrie-niryo-2026",
        "Global Industrie",
        "Niryo at Global Industrie 2026",
        "https://mygi.global-industrie.com/event/gi-2026-salon-exhibition/product/UHJvZHVjdF8xNDIxMTA0",
        "reference",
    ),
    src(
        "roboticstomorrow-uma-2026",
        "RoboticsTomorrow",
        "UMA unveils its vision for humanoid robots",
        "https://www.roboticstomorrow.com/news/2026/07/07/uma-unveils-its-vision-for-the-next-generation-of-humanoid-robots/26813/",
        "press",
    ),
    src(
        "saclay-kalysta",
        "Université Paris-Saclay",
        "KALYSTA Actuation: towards an electrohydraulic humanoid robot",
        "https://www.universite-paris-saclay.fr/en/news/kalysta-actuation-towards-first-european-electrohydraulic-humanoid-robot",
        "reference",
    ),
    src(
        "renault-calvin-2026",
        "Renault Group",
        "Calvin, a new-generation robot in our plants",
        "https://www.renaultgroup.com/en/magazine/technology/calvin-a-new-generation-robot-is-born/",
        "company-site",
    ),
    src(
        "investingnews-usar-carester-2026",
        "Investing News Network",
        "USA Rare Earth and InfraVia deal with Carester",
        "https://investingnews.com/usa-rare-earth-infravia-deal/",
        "press",
    ),
    src(
        "nvidia-hugging-face-2026",
        "NVIDIA",
        "NVIDIA to acquire Hugging Face",
        "https://blogs.nvidia.com/blog/nvidia-to-acquire-hugging-face/",
        "company-site",
    ),
    src(
        "adweek-nvidia-hugging-face-2026",
        "Adweek",
        "Nvidia confirms purchase of Hugging Face",
        "https://www.adweek.com/dealroom/nvidia-confirms-purchase-of-hugging-face-for-nearly-13-billion/",
        "press",
    ),
].map((s) => (OPENED.has(s.id) ? { ...s, accessed: "2026-12-30" } : s));
