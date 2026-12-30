import type { Company, Segment } from "./types";

// Italian companies along the actuator chain for /italy. Plants of owners based
// elsewhere (Timken's Rollon, Sumitomo's Lafert, Allison's Brevini works) are
// sites of the parent in sites/italy.ts. Where a company's own address was not
// confirmed, `url` is a cited page about it.

type Rest = Omit<Company, "id" | "name" | "hqCountry" | "segment">;

const it = (id: string, name: string, segment: Segment, rest: Rest): Company => ({
    id,
    name,
    hqCountry: "IT",
    segment,
    ...rest,
});

const REE = "ree-mining-refining";
const MAG = "magnets-motors";
const GEAR = "gears-screws-bearings";
const BOT = "robot-actuator-oem";

export const ITALY_COMPANIES: Company[] = [
    // Magnets, wire, laminations and motors
    it("itelyum", "Itelyum Regeneration", REE, {
        stages: ["separation"],
        products: ["Rare earths recovered from used magnets (pilot)"],
        url: "https://en.ilsole24ore.com/art/itelyum-the-plant-that-recovers-rare-earths-lacks-input-material-AH105WbB",
        sources: ["sole24-itelyum-ree", "euronews-inspiree-2026"],
    }),
    it("arvedi", "Arvedi", MAG, {
        stages: ["motor"],
        products: ["Electrical steel for motors"],
        url: "https://gmk.center/en/news/the-italian-government-will-provide-arvedi-with-e22-5-million-in-support/",
        sources: ["mimit-arvedi-2026", "gmk-arvedi-2026"],
    }),
    it("eurogroup-laminations", "EuroGroup Laminations", MAG, {
        stages: ["motor"],
        ownership: { kind: "listed", ticker: "Euronext Milan: EGLA" },
        products: ["Motor stators and rotors"],
        url: "https://www.teleborsa.it/News/2026/11/16/egla-nei-nove-mesi-ricavi-a-581-1-milioni-5-4percent-e-perdita-di-18-4-milioni-209.html",
        sources: ["teleborsa-egla-9m-2026", "sole24-egla-fountainvest"],
    }),
    it("irce", "IRCE", MAG, {
        stages: ["motor"],
        ownership: { kind: "listed", ticker: "Euronext Milan: IRC" },
        products: ["Winding wire"],
        url: "https://financialreports.eu/filings/irce/interim-quarterly-report/2025/8335142",
        sources: ["irce-results-2026", "irce-q3-2025"],
    }),
    it("marsilli", "Marsilli", MAG, {
        stages: ["motor"],
        products: ["Coil and stator winding machines"],
        url: "https://automa.net/company/marsilli",
        sources: ["automa-marsilli"],
    }),
    it("tecnomatic", "Tecnomatic", MAG, {
        stages: ["motor"],
        products: ["Hairpin stators and the lines that make them"],
        url: "https://chargedevs.com/features/tecnomatic-helps-automakers-design-specialty-assembly-processes-for-advanced-stator-technologies",
        sources: ["chargedevs-tecnomatic", "comau-tecnomatic-2020"],
    }),
    it("laboratorio-elettrofisico", "Laboratorio Elettrofisico", MAG, {
        stages: ["magnet", "motor"],
        products: ["Magnetizing machines for rotors", "Magnet measurement"],
        url: "https://directindustry.com/soc/laboratorio-elettrofisico-16828.html",
        sources: ["directindustry-elettrofisico", "magneticsmag-elettrofisico"],
    }),
    it("phase-motion-control", "Phase Motion Control", MAG, {
        stages: ["motor"],
        products: ["Direct drive torque motors", "Integrated motors for mobile robots"],
        url: "https://www.phase.eu/",
        sources: ["directindustry-phase", "automa-phase"],
    }),
    it("motor-power-company", "Motor Power Company", MAG, {
        stages: ["motor"],
        products: ["Direct drive and frameless torque motors"],
        url: "https://www.motorpowerco.com/",
        sources: ["ethercat-motor-power", "a3-motor-power"],
    }),
    it("mini-motor", "Mini Motor", MAG, {
        stages: ["motor", "gearing"],
        products: ["Servomotors with built-in drives", "Gearmotors"],
        url: "https://directindustry.com/soc/mini-motor-spa-19783.html",
        sources: ["directindustry-mini-motor"],
    }),
    it("lika", "Lika Electronic", MAG, {
        stages: ["electronics"],
        products: ["Frameless encoders for robot joints"],
        url: "https://www.lika.it/",
        sources: ["ien-lika-robots", "ien-lika-motors"],
    }),
    it("seco", "SECO", BOT, {
        stages: ["electronics"],
        ownership: { kind: "listed", ticker: "Euronext Milan: IOT" },
        products: ["Computer modules for robots"],
        url: "https://www.roboticstomorrow.com/news/2026/09/07/neura-robotics-and-seco-join-forces-to-scale-physical-ai-from-europe/27054/",
        sources: ["roboticstomorrow-neura-seco", "tnw-neura-seco"],
    }),
    // Gears and screws
    it("bonfiglioli", "Bonfiglioli", GEAR, {
        stages: ["gearing", "motor"],
        ownership: { kind: "private" },
        products: ["Precision planetary gearboxes", "Servomotors", "Gearmotors"],
        url: "https://www.bonfiglioli.com/",
        sources: ["bonfiglioli-profile", "logisticsbusiness-bonfiglioli-abb"],
    }),
    it("rossi", "Rossi", GEAR, {
        stages: ["gearing"],
        ownership: { kind: "subsidiary", parent: "Moovimenta (formerly Habasit)" },
        products: ["Gear reducers", "Gearmotors"],
        url: "https://www.rossi.com/",
        sources: ["rossi-70-years"],
    }),
    it("varvel", "Varvel", GEAR, {
        stages: ["gearing"],
        products: ["Gear reducers", "Low-backlash planetary gearboxes"],
        url: "https://directindustry.com/soc/varvel-27841.html",
        sources: ["directindustry-varvel", "amas-varvel-rg"],
    }),
    it("reggiana-riduttori", "Reggiana Riduttori", GEAR, {
        stages: ["gearing"],
        ownership: { kind: "subsidiary", parent: "Interpump Group" },
        products: ["Planetary gearboxes"],
        url: "https://www.eima.it/en/4176/reggiana-riduttori-srl",
        sources: ["interpump-power-transmission", "eima-reggiana"],
    }),
    it("motovario", "Motovario", GEAR, {
        stages: ["gearing", "motor"],
        ownership: { kind: "subsidiary", parent: "TECO" },
        products: ["Gear reducers", "Gearmotors"],
        url: "https://www.motovario.com/",
        sources: ["wiki-motovario", "teco-gear-reducer"],
    }),
    it("servotecnica", "Servotecnica", GEAR, {
        stages: ["gearing", "motor"],
        ownership: { kind: "private" },
        products: ["Slip rings and servomotors", "Laifual reducers (distributor)"],
        url: "https://servotecnica.com/",
        sources: ["plantautomation-servotecnica", "servotecnica-laifual-2026"],
    }),
    it("umbragroup", "Umbragroup", GEAR, {
        stages: ["screw", "bearing"],
        ownership: { kind: "private" },
        products: ["Ball screws, mostly for aircraft"],
        url: "https://aiad.it/aziende-federate/umbragroup-2025/?lang=en",
        sources: ["aiad-umbragroup", "magneticsmag-umbragroup"],
    }),
    // Joints, hands and robots
    it("automationware", "AutomationWare", BOT, {
        stages: ["actuator", "robot"],
        products: ["Robot joints", "Collaborative robot arms"],
        url: "https://www.publiteconline.it/assemblaggio/?p=4070",
        sources: ["synapticon-automationware", "publitec-automationware"],
    }),
    it("comau", "Comau", BOT, {
        stages: ["robot"],
        ownership: { kind: "subsidiary", parent: "One Equity Partners" },
        products: ["Industrial robots", "Motor and battery assembly lines"],
        url: "https://www.comau.com/",
        sources: ["stellantis-comau-2024", "eib-comau-2025"],
    }),
    it("iit", "Istituto Italiano di Tecnologia", BOT, {
        stages: ["robot"],
        products: ["iCub and ergoCub humanoids", "HyQReal quadruped"],
        url: "https://moog.iit.it/about",
        sources: ["iit-ergocub-joints", "ieee-hyqreal"],
    }),
    it("generative-bionics", "Generative Bionics", BOT, {
        stages: ["robot"],
        ownership: { kind: "private" },
        products: ["GENE.01 humanoid"],
        url: "https://opentalk.iit.it/en/born-from-iit-generative-bionics-raises-e70-million-to-build-a-new-generation-of-intelligent-made-in-italy-humanoid-robots/",
        sources: ["robotreport-generative-bionics", "ie-gene01-2026"],
    }),
    it("oversonic", "Oversonic Robotics", BOT, {
        stages: ["robot"],
        ownership: { kind: "private" },
        products: ["RoBee humanoid"],
        url: "https://www.oversonicrobotics.com/",
        sources: ["oversonic-contacts", "roboticstomorrow-oversonic-stake"],
    }),
    it("sir-robotics", "SIR Robotics", BOT, {
        stages: ["robot"],
        ownership: { kind: "subsidiary", parent: "Wolong Electric" },
        products: ["Robot cells", "Humanoid integration"],
        url: "https://forbes.it/2026/02/05/cosi-sir-robotics-porta-robot-umanoidi-nel-mondo-reale",
        sources: ["pandaily-sir-agibot", "sole24-sir"],
    }),
    it("qbrobotics", "qbrobotics", BOT, {
        stages: ["actuator", "robot"],
        products: ["SoftHand robot hands", "Variable stiffness actuators"],
        url: "https://qbrobotics.com/",
        sources: ["ec-qbrobotics"],
    }),
    it("prensilia", "Prensilia", BOT, {
        stages: ["robot"],
        products: ["Mia Hand and IH2 Azzurra robot hands"],
        url: "https://humanoidroboticstechnology.com/company/prensilia/",
        sources: ["santanna-prensilia", "hrt-prensilia"],
    }),
    it("bionit-labs", "BionIT Labs", BOT, {
        stages: ["robot"],
        ownership: { kind: "private" },
        products: ["Adam's Hand for humanoids and prostheses"],
        url: "https://www.globenewswire.com/news-release/2026/01/19/3221264/0/en/BionIT-Labs-Launches-Adam-s-Hand-for-Humanoids-and-Service-Robots.html",
        sources: ["globenewswire-bionit", "siliconangle-bionit"],
    }),
];
