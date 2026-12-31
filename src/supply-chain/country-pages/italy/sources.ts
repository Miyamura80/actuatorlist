import type { SourceReuse } from "../../reuse";

// Sources behind the /italy dataset: company sites and directories for
// headquarters and plants, trade press for deals and status. Most were read
// from search results only, so just the opened ones carry an `accessed` date
// (see SourceRef in ../../sources).

// Structural copy of SourceRef: importing the type from ../../sources would make
// an import cycle, since ../../sources spreads this list into SOURCES.
type Kind =
    | "government"
    | "filing"
    | "industry-report"
    | "press"
    | "company-site"
    | "reference";

interface ItalySource {
    id: string;
    title: string;
    publisher: string;
    url: string;
    kind: Kind;
    reuse: SourceReuse;
    accessed?: string;
}

const src =
    (kind: Kind) =>
    (id: string, publisher: string, title: string, url: string): ItalySource => ({
        id,
        publisher,
        title,
        url,
        kind,
        reuse: "facts",
    });

const press = src("press");
const site = src("company-site");
const ref = src("reference");
const gov = src("government");
const report = src("industry-report");
const filing = src("filing");

// Pages opened and read on the date below; the rest were seen only in search.
const OPENED: ReadonlySet<string> = new Set(["ifr-italy-2026", "ieee-hyqreal"]);

export const ITALY_SOURCES: ItalySource[] = [
    report(
        "ifr-italy-2026",
        "International Federation of Robotics",
        "Five million robots now operate in factories globally",
        "https://ifr.org/ifr-press-releases/news/five-million-robots-now-operate-in-factories-globally",
    ),
    press(
        "ieee-hyqreal",
        "IEEE Spectrum",
        "IIT's HyQReal quadruped robot pulls an airplane",
        "https://spectrum.ieee.org/watch-iits-new-hyqreal-quadruped-robot-pull-an-airplane",
    ),
    press(
        "sole24-itelyum-ree",
        "Il Sole 24 Ore",
        "Itelyum's rare earth recovery plant lacks input material",
        "https://en.ilsole24ore.com/art/itelyum-the-plant-that-recovers-rare-earths-lacks-input-material-AH105WbB",
    ),
    press(
        "euronews-inspiree-2026",
        "Euronews",
        "Rare earths from electronic waste: the INSPIREE plant at Ceccano",
        "https://it.euronews.com/my-europe/2026/06/16/terre-rare-dai-rifiuti-elettronici-a-ceccano-il-primo-impianto-europeo-per-il-progetto-ins",
    ),
    press(
        "nova-inspiree-2026",
        "Agenzia Nova",
        "Environment ministry approves rare earth recovery plant",
        "https://www.agenzianova.com/en/news/?p=544587",
    ),
    gov(
        "mimit-arvedi-2026",
        "Italian Ministry of Enterprises",
        "Development agreement for Arvedi's Cremona site",
        "https://www.mimit.gov.it/it/notizie-stampa/siderurgia-mimit-autorizza-accordo-di-sviluppo-da-82-5-mln-per-progetto-arvedi-nel-sito-cremona",
    ),
    press(
        "gmk-arvedi-2026",
        "GMK Center",
        "Italy to support Arvedi with EUR 22.5 million",
        "https://gmk.center/en/news/the-italian-government-will-provide-arvedi-with-e22-5-million-in-support/",
    ),
    press(
        "teleborsa-egla-9m-2026",
        "Teleborsa",
        "EuroGroup Laminations: nine-month 2026 results",
        "https://www.teleborsa.it/News/2026/11/16/egla-nei-nove-mesi-ricavi-a-581-1-milioni-5-4percent-e-perdita-di-18-4-milioni-209.html",
    ),
    press(
        "sole24-egla-fountainvest",
        "Il Sole 24 Ore",
        "India's stop ends the FountainVest deal for EuroGroup Laminations",
        "https://en.ilsole24ore.com/art/eurogroup-laminations-indias-stop-blows-up-fountainvest-deal-AIc5dsRB",
    ),
    filing(
        "irce-results-2026",
        "IRCE",
        "Results release, March 2026",
        "https://www.emarketstorage.it/sites/default/files/comunicati/2026-03/20260327_180235.pdf",
    ),
    filing(
        "irce-q3-2025",
        "IRCE",
        "Interim report, November 2025",
        "https://financialreports.eu/filings/irce/interim-quarterly-report/2025/8335142",
    ),
    ref(
        "automa-marsilli",
        "Automa.net",
        "Marsilli company profile",
        "https://automa.net/company/marsilli",
    ),
    press(
        "chargedevs-tecnomatic",
        "Charged EVs",
        "Tecnomatic and hairpin stator assembly",
        "https://chargedevs.com/features/tecnomatic-helps-automakers-design-specialty-assembly-processes-for-advanced-stator-technologies",
    ),
    site(
        "comau-tecnomatic-2020",
        "Comau",
        "Comau and Tecnomatic partnership release",
        "https://www.comau.com/wp-content/uploads/2020/07/Comau_Tecnomatic_partnership_PR_ENG.pdf",
    ),
    ref(
        "directindustry-elettrofisico",
        "DirectIndustry",
        "Laboratorio Elettrofisico company page",
        "https://directindustry.com/soc/laboratorio-elettrofisico-16828.html",
    ),
    press(
        "magneticsmag-elettrofisico",
        "Magnetics Magazine",
        "Magnetizing stations from Laboratorio Elettrofisico",
        "https://magneticsmag.com/new-innovations-in-magnetizing-stations-and-magnetic-measurement-from-laboratorio-elettrofisico/",
    ),
    ref(
        "directindustry-phase",
        "DirectIndustry",
        "Phase Motion Control company page",
        "https://www.directindustry.com/soc/phase-motion-control-4598373.html",
    ),
    ref(
        "automa-phase",
        "Automa.net",
        "Phase Motion Control company profile",
        "https://automa.net/company/phase-motion-control",
    ),
    ref(
        "ethercat-motor-power",
        "EtherCAT Technology Group",
        "Motor Power Company member page",
        "https://www.ethercat.org/en/members/members_CE24969F0396449BB424B9A5448F613C.htm",
    ),
    ref(
        "a3-motor-power",
        "Automate",
        "Motor Power Company exhibitor page",
        "https://www.automateshow.com/exhibitors/motor-power-company-srl",
    ),
    ref(
        "directindustry-mini-motor",
        "DirectIndustry",
        "Mini Motor company page",
        "https://directindustry.com/soc/mini-motor-spa-19783.html",
    ),
    press(
        "ien-lika-robots",
        "Industrial Engineering News",
        "Encoders for industrial robots",
        "https://ien.eu/article/encoders-for-industrial-robots",
    ),
    press(
        "ien-lika-motors",
        "Industrial Engineering News",
        "Encoders for robotics and motors",
        "https://www.ien.eu/article/encoders-for-robotics-and-motors",
    ),
    press(
        "roboticstomorrow-neura-seco",
        "RoboticsTomorrow",
        "NEURA Robotics and SECO join forces",
        "https://www.roboticstomorrow.com/news/2026/09/07/neura-robotics-and-seco-join-forces-to-scale-physical-ai-from-europe/27054/",
    ),
    press(
        "tnw-neura-seco",
        "The Next Web",
        "NEURA and SECO will build robot compute modules in Europe",
        "https://thenextweb.com/news/neura-seco-robot-compute-modules-europe",
    ),
    site(
        "bonfiglioli-profile",
        "Bonfiglioli",
        "Company profile",
        "https://www.bonfiglioli.com/_default_upload_bucket/Company%20Profile_uk%20R05_5.pdf",
    ),
    press(
        "logisticsbusiness-bonfiglioli-abb",
        "Logistics Business",
        "Custom solutions for mobile and collaborative robotics",
        "https://www.logisticsbusiness.com/materials-handling-warehousing/agv-amr-robots/custom-solutions-for-mobile-collaborative-robotics/",
    ),
    press(
        "pt-bonfiglioli-robotics",
        "Power Transmission Engineering",
        "Bonfiglioli expands drive technology for robotics",
        "https://powertransmission.com/bonfiglioli-expands-drive-technology-for-robotics",
    ),
    site(
        "bonfiglioli-rovereto-10",
        "Bonfiglioli",
        "10th anniversary of the Rovereto Excellence Center",
        "https://www.bonfiglioli.com/uk/en/news/10-anniversay-rovereto",
    ),
    press(
        "khl-sampingranaggi",
        "KHL",
        "Bonfiglioli acquires Sampingranaggi",
        "https://www.khl.com/news/bonfiglioli-acquired-sampingranaggi/8011006.article",
    ),
    site(
        "rossi-70-years",
        "Rossi",
        "The future and 70 years of history",
        "https://www.rossi.com/en/News/2023/The-future-and-70-years-of-history",
    ),
    ref(
        "directindustry-varvel",
        "DirectIndustry",
        "Varvel company page",
        "https://directindustry.com/soc/varvel-27841.html",
    ),
    ref(
        "amas-varvel-rg",
        "Amas Energy",
        "Varvel RG planetary gearboxes with reduced backlash",
        "https://www.amasenergy.com/14416-oborudovanie-materialy-rg-series-planetary-gearbox-reduced-backlash",
    ),
    site(
        "interpump-power-transmission",
        "Transtecno",
        "Interpump power transmission division",
        "https://transtecno.com/wp-content/uploads/2023/09/Interpump-Power-Transmission-Division_0623.pdf",
    ),
    ref(
        "eima-reggiana",
        "EIMA",
        "Reggiana Riduttori exhibitor page",
        "https://www.eima.it/en/4176/reggiana-riduttori-srl",
    ),
    ref(
        "wiki-motovario",
        "Wikipedia",
        "Motovario",
        "https://en.wikipedia.org/wiki/Motovario",
    ),
    site(
        "teco-gear-reducer",
        "TECO",
        "Gear reducers",
        "https://www.teco.com.tw/en-us/products/gear-reducer/",
    ),
    ref(
        "plantautomation-servotecnica",
        "Plant Automation Technology",
        "Servotecnica supplier page",
        "https://www.plantautomation-technology.com/suppliers/servotecnica-italia",
    ),
    site(
        "servotecnica-laifual-2026",
        "Servotecnica",
        "Servotecnica and Laifual, March 2026",
        "https://servotecnica.com/wp-content/uploads/2026/03/Press26_03_Svt_Laifual_Tecnologie-Meccaniche.pdf",
    ),
    site(
        "servotecnica-laifual-brand",
        "Servotecnica",
        "Laifual brand page",
        "https://it.servotecnica.com/en/brand/laifual/",
    ),
    ref(
        "aiad-umbragroup",
        "AIAD",
        "Umbragroup member profile",
        "https://aiad.it/aziende-federate/umbragroup-2025/?lang=en",
    ),
    press(
        "magneticsmag-umbragroup",
        "Magnetics Magazine",
        "Umbragroup builds its portfolio in electrification",
        "https://magneticsmag.com/umbragroup-builds-its-portfolio-technology-in-electrification-markets/",
    ),
    site(
        "synapticon-automationware",
        "Synapticon",
        "AutomationWare success story",
        "https://www.synapticon.com/en/motion-control-success-stories/automationware-success-story",
    ),
    press(
        "publitec-automationware",
        "Publitec",
        "Collaborative robotics is already 5.0",
        "https://www.publiteconline.it/assemblaggio/?p=4070",
    ),
    site(
        "stellantis-comau-2024",
        "Stellantis",
        "Stellantis completes Comau transaction",
        "https://www.stellantis.com/en/news/press-releases/2024/december/stellantis-successfully-completes-comau-transaction",
    ),
    press(
        "justauto-comau",
        "Just Auto",
        "Stellantis completes Comau transaction",
        "https://www.just-auto.com/news/stellantis-comau-transaction-completion/",
    ),
    press(
        "justauto-comau-exit",
        "Just Auto",
        "Stellantis could fully exit Comau, report says",
        "https://www.just-auto.com/news/stellantis-to-fully-exit-comau/",
    ),
    press(
        "electrive-comau-2025",
        "electrive",
        "Stellantis finalises Comau transaction",
        "https://www.electrive.com/es/2025/01/03/stellantis-finalises-comau-transaction/",
    ),
    gov(
        "eib-comau-2025",
        "European Investment Bank",
        "EUR 50 million to Comau for robotics research",
        "https://www.eib.org/en/press/all/2025-555-eib-eur50-million-to-comau-for-research-and-development-in-robotics-advanced-automation-and-digital-technologies-for-various-industrial-sectors",
    ),
    ref(
        "fim-comau-2024",
        "FIM-CISL",
        "Comau and the unions meet on Grugliasco, December 2024",
        "https://fim-cisl.it/wp-content/uploads/2024/12/20241213-incontro-tra-Gorlier-e-i-sindacati.pdf",
    ),
    site(
        "omron-comau-2026",
        "OMRON Robotics",
        "OMRON and Comau partnership",
        "https://robotics.omron.com/news/omron-comau-partnership/",
    ),
    press(
        "robotreport-comau-omron",
        "The Robot Report",
        "Comau and OMRON Robotics partner",
        "https://www.therobotreport.com/comau-omron-robotics-partner-offer-robotics-more-industries/",
    ),
    site(
        "iit-ergocub-joints",
        "IIT",
        "ergoCub 1 joints",
        "https://icub-tech-iit.github.io/documentation/ergoCub1/ergoCub1-joints",
    ),
    site(
        "moog-iit-lab",
        "Moog and IIT",
        "About the joint lab",
        "https://moog.iit.it/about",
    ),
    site(
        "iit-generative-bionics",
        "IIT",
        "Generative Bionics raises EUR 70 million",
        "https://opentalk.iit.it/en/born-from-iit-generative-bionics-raises-e70-million-to-build-a-new-generation-of-intelligent-made-in-italy-humanoid-robots/",
    ),
    press(
        "robotreport-generative-bionics",
        "The Robot Report",
        "From iCub to humanoids: Generative Bionics raises $81M",
        "https://www.therobotreport.com/from-icub-to-humanoids-generative-bionics-raises-81m/",
    ),
    press(
        "ie-gene01-2026",
        "Interesting Engineering",
        "GENE.01 humanoid unveiled",
        "https://interestingengineering.com/ai-robotics/new-gene-01-humanoid-robot-unveiled",
    ),
    site(
        "synapticon-generative-bionics",
        "Synapticon",
        "Synapticon and Generative Bionics partnership",
        "https://synapticon.com/en/newslist/synapticon-generative-bionics-partnerschaft",
    ),
    press(
        "ca-generative-bionics",
        "Computer & Automation",
        "Robotics drives from Europe",
        "https://www.computer-automation.de/robotics-en/robotics-drives-from-europe--synapticon-and-generative-bionics-partner-up.htm",
    ),
    site(
        "oversonic-contacts",
        "Oversonic Robotics",
        "Contacts",
        "https://www.oversonicrobotics.com/contacts/",
    ),
    press(
        "prnewswire-oversonic-st",
        "PR Newswire",
        "Oversonic signs humanoid supply agreement with STMicroelectronics",
        "https://tools.prnewswire.com/en-us/live/20813/release/20251222EN52198",
    ),
    press(
        "roboticstomorrow-oversonic-st",
        "RoboticsTomorrow",
        "Oversonic and STMicroelectronics supply agreement",
        "https://www.roboticstomorrow.com/news/2025/12/22/oversonic-robotics-signs-humanoid-robots-supply-agreement-with-stmicroelectronics/25937/",
    ),
    press(
        "roboticstomorrow-oversonic-stake",
        "RoboticsTomorrow",
        "STMicroelectronics and others take a stake in Oversonic",
        "https://www.roboticstomorrow.com/news/2026/06/23/oversonic-robotics-stmicroelectronics-fondazione-enea-tech-biomedical-and-spotinvest-acquire-a-stake-in-the-company/26762/",
    ),
    press(
        "eetasia-st-oversonic",
        "EE Times Asia",
        "ST backs Oversonic",
        "https://www.eetasia.com/st-backs-oversonic-as-it-expands-humanoid-robotics-development/",
    ),
    press(
        "pandaily-sir-agibot",
        "Pandaily",
        "AgiBot invests in Wolong Electric's SIR Robotics",
        "https://pandaily.com/agi-bot-invests-in-wolong-electric-s-sir-robotics-to-advance-embodied-ai",
    ),
    press(
        "sole24-sir",
        "Il Sole 24 Ore",
        "SIR Robotics links Italy and China",
        "https://en.ilsole24ore.com/art/sir-robotics-links-italia-and-china-and-also-handles-e-commerce-shipments-AJstffWB",
    ),
    press(
        "forbes-sir-2026",
        "Forbes Italia",
        "SIR Robotics brings humanoids to real work",
        "https://forbes.it/2026/02/05/cosi-sir-robotics-porta-robot-umanoidi-nel-mondo-reale",
    ),
    site(
        "sir-our-company",
        "SIR Robotics",
        "Our company",
        "https://www.sir-robotics.com/our-company/",
    ),
    press(
        "avvenire-sir",
        "Avvenire",
        "Humanoid robots are already among us",
        "https://www.avvenire.it/economia/lavorano-ci-fanno-compagnia-giocano-i-robot-umanoidi-sono-gia-in-mezzo-a-noi_106676",
    ),
    site(
        "agibot-milan-2026",
        "AgiBot",
        "AgiBot's Italian launch in Milan",
        "https://www.agibot.com/article/231/detail/39.html",
    ),
    gov(
        "ec-qbrobotics",
        "European Commission",
        "Innovation Radar: qbrobotics",
        "https://innovation-radar.ec.europa.eu/innovator/951287343",
    ),
    ref(
        "santanna-prensilia",
        "Scuola Superiore Sant'Anna",
        "Prensilia spin-off page",
        "https://www.santannapisa.it/en/spin/prensilia-srl",
    ),
    ref(
        "hrt-prensilia",
        "Humanoid Robotics Technology",
        "Prensilia company page",
        "https://humanoidroboticstechnology.com/company/prensilia/",
    ),
    press(
        "globenewswire-bionit",
        "GlobeNewswire",
        "BionIT Labs launches Adam's Hand for humanoids",
        "https://www.globenewswire.com/news-release/2026/01/19/3221264/0/en/BionIT-Labs-Launches-Adam-s-Hand-for-Humanoids-and-Service-Robots.html",
    ),
    press(
        "siliconangle-bionit",
        "SiliconANGLE",
        "BionIT raises $7.2M for robot hands",
        "https://siliconangle.com/2026/12/23/italian-startup-bionit-raises-7-2m-to-adapt-its-bionic-hands-for-robotics/",
    ),
    site(
        "allison-reggio-emilia",
        "Allison Transmission",
        "Production plant Italy",
        "https://allisonoffhighway.com/?p=5107",
    ),
    press(
        "barchart-allison-2026",
        "Barchart",
        "Allison completes purchase of Dana's off-highway business",
        "https://www.barchart.com/story/news/36860165/allison-transmission-completes-acquisition-of-dana-incorporated-s-off-highway-drive-motion-systems-business-creating-a-premier-global-industrial-leader",
    ),
    site("rollon-about", "Rollon", "About us", "https://www.rollon.com/en/about-us"),
    press(
        "wiley-rollon-2022",
        "Wiley Industry News",
        "Rollon builds new plant in Italy",
        "https://wileyindustrynews.com/en/news/rollon-builds-new-plant-in-italy",
    ),
    site(
        "ur-rollon-ctu",
        "Universal Robots",
        "Rollon in the UR marketplace",
        "https://www.universal-robots.com/marketplace/partner/a46P4000001Ob9RIAS",
    ),
    site(
        "skf-airasca-2025",
        "SKF",
        "Super-precision bearing facility opens in Airasca",
        "https://news.cision.com/skf/r/skf-inaugurates-super-precision-bearing-facility-in-airasca--italy,c4237299",
    ),
    press(
        "pt-lafert-2022",
        "Power Transmission Engineering",
        "Lafert opens new plant in San Dona di Piave",
        "https://www.powertransmission.com/lafert-introduces-new-plant-in-san-dona-di-piave",
    ),
    site(
        "sumitomo-lafert",
        "Sumitomo Drive Technologies",
        "Lafert brushless servo motors",
        "https://emeia.sumitomodrive.com/en-gb/electric-motors/lafert-brushless-servo-motors",
    ),
    site(
        "moog-casella-2015",
        "Moog",
        "Moog invests in the Casella operations",
        "https://www.moog.com/news/operating-group-news/2015/moog-continues-to-invest-in-the-casella-operations/",
    ),
    site(
        "moog-roller-screws-2023",
        "Moog",
        "Customized roller screws in six weeks",
        "https://www.moog.com/news/operating-group-news/2023/Moog-Roller-Screws-in-Six-Weeks.html",
    ),
    press(
        "designnews-moog-screws",
        "Design News",
        "Moog opens a ball screw and roller screw facility",
        "https://showcase.designnews.com/moog-opens-new-facility-for-the-design-and-news021475.html",
    ),
    gov(
        "bz-elektrisola",
        "Bolzano Chamber of Commerce",
        "Elektrisola Atesina",
        "https://www.bz.camcom.it/en/printpdf/elektrisola-atesina-gmbh",
    ),
    site(
        "emag-samputensili",
        "EMAG",
        "Samputensili becomes EMAG SU",
        "https://www.emag.com/press/news/single-view/article/samputensili-machine-tools-and-samputensili-clc-have-become-emag-su.html",
    ),
    site(
        "st-300mm",
        "STMicroelectronics",
        "Manufacturing strategic programmes",
        "https://www.st.com/content/st_com/en/about/manufacturing-at-st/our-strategic-programs.html",
    ),
    site(
        "st-catania",
        "STMicroelectronics",
        "Catania site",
        "https://www.st.com/content/st_com/en/about/manufacturing-at-st/our-facilities/catania-st-site.html",
    ),
].map((s) => (OPENED.has(s.id) ? { ...s, accessed: "2026-12-30" } : s));
