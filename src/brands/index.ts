// Company and brand identity for logos: one entry per company the site names,
// keyed to its primary web domain (the logo provider's lookup key). A `null`
// domain is deliberate: the company has no verified site, so the UI draws a
// monogram instead of guessing. Shared by the browser (CompanyLogo) and tests.
//
// Verification (Oct 2026): domains were checked by web search; these were also
// confirmed as the company's own domain by Logo.dev brand search: robstride.com,
// allient.com, iflight.com, nidec.com, hiwonder.com, menlo.ai, menlovc.com,
// unitzero.ai, i2rt.com, mindrobotics.com, proception.ai, minervahumanoids.com,
// theker.ai, pollen-robotics.com. Every domain returns a Logo.dev logo except lkmotor.cn (LKMTech),
// which renders as a monogram.

import { canonicalBrand } from "../catalog/brands";
import { STARTUPS } from "../startups";
import selfHosted from "./self-hosted.json";

export interface BrandEntry {
    id: string;
    name: string;
    // Primary web domain, or null when unverified.
    domain: string | null;
    // Other spellings the datasets use, matched after normalisation.
    aliases?: string[];
    // Self-hosted logo under frontend/public; wins over the logo provider.
    logo?: string;
    // "light" for a dark mark that disappears on the black HUD: drawn on a
    // pale tile with the provider's light-theme variant.
    tile?: "light";
    // A wide wordmark that cannot be read in a small tile: below this size
    // (px) the UI draws the initials.
    minSize?: number;
    // The company's own short form, when it is not the first letters.
    initials?: string;
}

type Row = [id: string, name: string, domain: string | null, aliases?: string[]];

// Actuator, motor and gearbox makers (frontend/src/data/actuators.json).
const MAKERS: Row[] = [
    ["cubemars", "CubeMars", "cubemars.com", ["T-Motor"]],
    ["unitree", "Unitree", "unitree.com", ["Unitree Robotics"]],
    ["robotis", "Robotis", "robotis.com", ["Dynamixel"]],
    ["myactuator", "MyActuator", "myactuator.com"],
    ["robstride", "RobStride", "robstride.com"],
    ["steadywin", "Steadywin", "steadywin-motor.com", ["SteadyWin"]],
    ["waveshare", "Waveshare", "waveshare.com"],
    ["feetech", "Feetech", "feetechrc.com"],
    ["harmonic-drive", "Harmonic Drive", "harmonicdrive.net", ["Harmonic Drive LLC"]],
    ["mjbots", "mjbots", "mjbots.com"],
    ["odrive", "ODrive", "odriverobotics.com", ["ODrive Robotics"]],
    ["leaderdrive", "Leaderdrive", "leaderdrive.com"],
    ["damiao", "DAMIAO", "damiaokeji.com", ["DMBots"]],
    ["nidec", "Nidec", "nidec.com", ["Nidec Drive Technology"]],
    ["xiaomi", "Xiaomi", "mi.com"],
    ["hiwonder", "Hiwonder", "hiwonder.com", ["LewanSoul"]],
    ["innfos", "INNFOS", "innfos.com"],
    ["ipower", "iPower", "iflight.com", ["iPower Motor"]],
    ["nabtesco", "Nabtesco", "nabtesco.com"],
    ["actuonix", "Actuonix", "actuonix.com"],
    ["iris-dynamics", "Iris Dynamics", "irisdynamics.com"],
    ["ultra-motion", "Ultra Motion", "ultramotion.com"],
    ["techrobots", "Techrobots", "techsoft-robots.com"],
    ["xrobotek", "Xrobotek", "xrobotek.com"],
    ["jiecang", "JIECANG", "jiecang.com"],
    ["spinea", "Spinea", "spinea.com"],
    ["maxon", "maxon", "maxongroup.com"],
    ["tq-systems", "TQ-Systems", "tq-group.com"],
    [
        "allied-motion",
        "Allied Motion",
        "allient.com",
        ["Allied Motion / Allient", "Allient"],
    ],
    ["vesc", "VESC / Trampa", "trampa.co.uk", ["Trampa / VESC Project", "Trampa"]],
    ["trinamic", "Trinamic", "analog.com", ["Analog Devices"]],
    ["lkmtech", "LKMTech", "lkmotor.cn", ["LK Motor"]],
    // Asimov 1 joint motors (#100). encos.cn is 南京因克斯智能科技 (Nov 2026).
    ["encos", "ENCOS", "encos.cn"],
    // Vendor submission (#207): 广东智凝精控科技有限公司, Shenzhen.
    ["genius-control", "Genius Control", "genicontrol.com"],
    ["atar", "ATAR", "atarrobot.com", ["ATAR Robot"]],
    // Japanese motor makers added with their robot-joint motors (Nov 2026).
    // MinebeaMitsumi's row sits with the /japan registry companies below.
    ["mabuchi-motor", "Mabuchi Motor", "mabuchi-motor.com", ["Mabuchi"]],
];

// Robot makers and the people behind the robot data (robots.json).
const ROBOT_MAKERS: Row[] = [
    ["menlo-research", "Menlo Research", "menlo.ai"],
    ["1x", "1X Technologies", "1x.tech", ["1X"]],
    ["booster", "Booster Robotics", "booster.tech", ["Booster"]],
    ["i2rt", "i2RT Robotics", "i2rt.com", ["i2RT"]],
    ["unitzero", "UnitZero", "unitzero.ai"],
    ["pollen", "Pollen Robotics", "pollen-robotics.com", ["Pollen"]],
    // Domains from the robots.json sources for #104's new robots.
    ["fourier", "Fourier", "fftai.com", ["Fourier Intelligence"]],
    ["agility", "Agility Robotics", "agilityrobotics.com", ["Agility"]],
    ["agilex", "AgileX Robotics", "agilex.ai", ["AgileX"]],
    ["therobotstudio", "TheRobotStudio", "therobotstudio.com"],
    ["hello-robot", "Hello Robot", "hello-robot.com"],
    ["franka", "Franka Robotics", "franka.de", ["Franka"]],
    // Bay Area makers added Dec 2026; domains checked on each maker's own
    // site. "Flexiv" alone is also a Dutch property firm.
    ["flexiv", "Flexiv Robotics", "flexiv.com", ["Flexiv"]],
    ["weave", "Weave Robotics", "weaverobotics.com"],
    ["dexterity", "Dexterity", "dexterity.ai"],
    ["robot-com", "Robot.com", "robot.com"],
    // Domain from its own product page (yor.manmaruai.co.jp) in robots.json.
    ["manmaru", "ManmaruAI", "manmaruai.co.jp", ["Manmaru"]],
    // The Asimov 1 bill of materials, not a company: always a monogram.
    ["asimov-bom", "Asimov BOM", null],
];

// Humanoid makers on /humanoids (src/humanoids) not listed elsewhere. Domains
// are each robot's product_url or the maker's own page in its sources. Kepler's
// sources are press coverage only, so it stays a monogram.
const HUMANOID_MAKERS: Row[] = [
    ["figure", "Figure AI", "figure.ai", ["Figure"]],
    ["apptronik", "Apptronik", "apptronik.com"],
    ["walden", "Walden Robotics", "waldenrobotics.com", ["Walden"]],
    ["sanctuary", "Sanctuary AI", "sanctuary.ai", ["Sanctuary"]],
    ["kscale", "K-Scale Labs", "kscale.dev", ["K-Scale"]],
    ["xpeng", "XPeng", "xpeng.com", ["XPENG Robotics"]],
    [
        "berkeley-hybrid-robotics",
        "UC Berkeley Hybrid Robotics",
        "berkeley-humanoid.org",
        ["Berkeley Humanoid"],
    ],
    ["kepler", "Kepler", null, ["Kepler Robotics"]],
];

// Supply-chain registry companies (src/supply-chain/companies) and the
// familiar-market leaders on /lab/supply-chain (DOMINANCE_MARKETS). Domains are
// each company's own site from the registry `url`; the two the registry only
// cites through Wikipedia stay null (monogram). Nidec, Nabtesco, Leaderdrive,
// Unitree and Xiaomi are already listed above.
const SUPPLY_CHAIN: Row[] = [
    ["mp-materials", "MP Materials", "mpmaterials.com"],
    ["china-northern-rare-earth", "China Northern Rare Earth", "reht.com"],
    ["china-rare-earth-group", "China Rare Earth Group", null],
    ["shenghe-resources", "Shenghe Resources", null],
    ["shin-etsu-chemical", "Shin-Etsu Chemical", "shinetsu.co.jp"],
    ["jl-mag", "JL MAG Rare-Earth", "jlmag.com.cn", ["JL MAG"]],
    ["harmonic-drive-systems", "Harmonic Drive Systems", "hds.co.jp"],
    ["timken", "Timken", "timken.com"],
    ["tesla", "Tesla", "tesla.com"],
    ["boston-dynamics", "Boston Dynamics", "bostondynamics.com"],
    ["hyundai-mobis", "Hyundai Mobis", "mobis.com"],
    ["rainbow-robotics", "Rainbow Robotics", "rainbow-robotics.com"],
    ["fanuc", "FANUC", "fanuc.co.jp"],
    ["yaskawa", "Yaskawa Electric", "yaskawa-global.com", ["Yaskawa"]],
    ["ubtech", "UBTech Robotics", "ubtrobot.com", ["UBTech"]],
    ["agibot", "AgiBot", "agibot.com"],
    ["tuopu-group", "Ningbo Tuopu Group", "tuopu.com", ["Tuopu"]],
    ["google", "Google", "google.com"],
    ["bing", "Bing", "bing.com"],
    ["apple", "Apple", "apple.com"],
    ["samsung", "Samsung", "samsung.com", ["Samsung Electronics"]],
    ["vivo", "vivo", "vivo.com"],
    ["oppo", "OPPO", "oppo.com"],
    // /japan (#79): Japanese companies and the foreign partners their links
    // reach. JARE, Santoku and Caremag have no verified site of their own.
    ["jogmec", "JOGMEC", "jogmec.go.jp"],
    ["sojitz", "Sojitz", "sojitz.com"],
    ["jare", "Japan Australia Rare Earths (JARE)", null, ["JARE"]],
    ["toyota-tsusho", "Toyota Tsusho", "toyota-tsusho.com"],
    ["santoku", "Santoku", null],
    ["iwatani", "Iwatani", "iwatani.co.jp"],
    ["resonac", "Resonac", "resonac.com", ["Showa Denko"]],
    ["lynas", "Lynas Rare Earths", "lynasrareearths.com", ["Lynas"]],
    ["caremag", "Caremag", null],
    ["irel", "IREL (India)", "irel.co.in", ["IREL"]],
    ["proterial", "Proterial", "proterial.com"],
    ["tdk", "TDK", "tdk.com"],
    ["daido-steel", "Daido Steel", "daido.co.jp"],
    ["mitsubishi-electric", "Mitsubishi Electric", "mitsubishielectric.com"],
    ["tamagawa-seiki", "Tamagawa Seiki", "tamagawa-seiki.com"],
    ["oriental-motor", "Oriental Motor", "orientalmotor.com"],
    ["sanyo-denki", "Sanyo Denki", "sanyodenki.com"],
    ["shinano-kenshi", "Shinano Kenshi", "shinano.com"],
    ["aichi-steel", "Aichi Steel", "aichi-steel.co.jp"],
    ["neo-performance", "Neo Performance Materials", "neomaterials.com"],
    ["noveon-magnetics", "Noveon Magnetics", "noveon.co"],
    ["sumitomo-heavy", "Sumitomo Heavy Industries", "shi.co.jp"],
    ["thk", "THK", "thk.com"],
    ["nsk", "NSK", "nsk.com"],
    ["ntn", "NTN", "ntnglobal.com"],
    ["jtekt", "JTEKT", "jtekt.co.jp"],
    ["nippon-thompson", "Nippon Thompson (IKO)", "ikont.co.jp", ["IKO"]],
    ["minebea-mitsumi", "MinebeaMitsumi", "minebeamitsumi.com"],
    ["tsubakimoto-chain", "Tsubakimoto Chain", "tsubakimoto.com"],
    ["kawasaki-heavy", "Kawasaki Heavy Industries", "kawasaki.com"],
    ["denso-wave", "Denso Wave", "denso-wave.com"],
    ["seiko-epson", "Seiko Epson", "epson.com", ["Epson"]],
    ["nachi-fujikoshi", "Nachi-Fujikoshi", "nachi-fujikoshi.co.jp"],
    ["mujin", "Mujin", "mujin.co.jp"],
    ["kawada-robotics", "Kawada Robotics", "kawadarobot.co.jp"],
    ["honda", "Honda", "honda.com"],
    ["toyota-motor", "Toyota Motor", "toyota.com", ["Toyota"]],
    ["yamaha-motor", "Yamaha Motor", "yamaha-motor.com"],
    ["omron", "OMRON", "omron.com"],
    ["smc", "SMC", "smcworld.com"],
    ["iai", "IAI", "intelligentactuator.com"],
    ["shibaura-machine", "Shibaura Machine", "shibaura-machine.co.jp"],
    ["techman-robot", "Techman Robot", "tm-robot.com"],
    ["kuka", "KUKA", "kuka.com"],
    ["abb", "ABB Robotics", "abb.com", ["ABB"]],
    // /sc/cnc: CNC machine makers. Create Century's own site is not confirmed.
    ["dmg-mori", "DMG Mori", "dmgmori.com"],
    ["trumpf", "Trumpf", "trumpf.com"],
    ["amada", "Amada", "amada.com"],
    ["makino", "Makino", "makino.com"],
    ["okuma", "Okuma", "okuma.com"],
    ["dn-solutions", "DN Solutions", "dn-solutions.com"],
    ["haas", "Haas Automation", "haascnc.com"],
    ["tsugami", "Tsugami", "tsugami.co.jp"],
    ["create-century", "Create Century", null],
    ["citizen", "Citizen Watch", "citizenwatch.com"],
    ["haitian-precision", "Haitian Precision", "haitianprecision.com"],
    ["brother", "Brother", "global.brother"],
    ["star-micronics", "Star Micronics", "starmicronics.com"],
    ["hurco", "Hurco", "hurco.com"],
    ["mazak", "Yamazaki Mazak", "mazak.com", ["Mazak"]],
    // /korea (#81): Korean companies, foreign makers with Korean plants and
    // the partners their links reach. Domains not confirmed during research
    // stay null (monogram).
    ["korea-zinc", "Korea Zinc", "koreazinc.co.kr"],
    ["posco-international", "POSCO International", "poscointl.com"],
    ["ls-eco-energy", "LS Eco Energy", "lsecoenergy.com"],
    ["komir", "KOMIR", "komir.or.kr"],
    ["asm", "Australian Strategic Materials (ASM)", "asm-au.com", ["ASM"]],
    ["reelement", "ReElement Technologies", null, ["ReElement"]],
    ["arafura", "Arafura Rare Earths", "arultd.com", ["Arafura"]],
    ["star-group", "Star Group Industrial", null, ["Star Group"]],
    ["lg-innotek", "LG Innotek", "lginnotek.com"],
    ["samsung-electro-mechanics", "Samsung Electro-Mechanics", "samsungsem.com"],
    ["higen-rnm", "HIGEN RNM", "higenrnm.com", ["Higen Motor"]],
    ["snt-motiv", "SNT Motiv", "sntmotiv.com"],
    ["samhyun", "Samhyun", null],
    ["spg", "SPG", "spg.co.kr"],
    ["sbb-tech", "SBB Tech", null],
    ["woorim-pts", "Woorim PTS", null],
    ["samick-thk", "Samick THK", "samickthk.co.kr"],
    ["schaeffler", "Schaeffler", "schaeffler.com"],
    ["hyundai-motor", "Hyundai Motor", "hyundai.com"],
    ["doosan-robotics", "Doosan Robotics", "doosanrobotics.com"],
    ["hd-hyundai-robotics", "HD Hyundai Robotics", "hyundai-robotics.com"],
    ["lg-electronics", "LG Electronics", "lg.com"],
    ["naver-labs", "Naver Labs", "naverlabs.com"],
    ["hanwha-robotics", "Hanwha Robotics", "hanwha.com"],
    ["neuromeka", "Neuromeka", "neuromeka.com"],
    ["wonik-robotics", "Wonik Robotics", null],
    ["angel-robotics", "Angel Robotics", "angel-robotics.com"],
    ["bear-robotics", "Bear Robotics", "bearrobotics.ai"],
    ["onexia", "ONExia", null],
    ["kimm", "Korea Institute of Machinery & Materials (KIMM)", "kimm.re.kr", ["KIMM"]],
    // /alts (#78): makers of the alternative actuator technologies.
    ["renault-group", "Renault Group", "renaultgroup.com", ["Renault"]],
    ["bmw-group", "BMW Group", "bmwgroup.com", ["BMW"]],
    ["turntide", "Turntide Technologies", "turntide.com", ["Turntide"]],
    ["conifer", "Conifer", "conifer.io"],
    ["niron-magnetics", "Niron Magnetics", "nironmagnetics.com", ["Niron"]],
    [
        "cambridge-mechatronics",
        "Cambridge Mechatronics",
        "cambridgemechatronics.com",
        ["CML"],
    ],
    ["festo", "Festo", "festo.com"],
    ["barrett-technology", "Barrett Technology", "barrett.com", ["Barrett"]],
    ["magnomatics", "Magnomatics", "magnomatics.com"],
    // /bom (#76): part makers the teardowns add.
    ["cmsemicon", "Cmsemicon", null],
    ["gigadevice", "GigaDevice", null],
    ["novosense", "NOVOSENSE", "novosns.com"],
    ["jiejie-micro", "JieJie Microelectronics", null, ["JieJie"]],
    ["infineon", "Infineon", null],
    ["ams-osram", "ams OSRAM", "ams-osram.com"],
    // /china (#80): Chinese companies and partners. Domains only where a
    // source in the dataset is the company's own site; the rest stay null.
    ["baotou-steel", "Baotou Steel", null],
    ["xiamen-tungsten", "Xiamen Tungsten", null],
    [
        "china-rare-earth-nonferrous",
        "China Rare Earth Nonferrous Metals (ex-Guangsheng)",
        null,
        ["Guangsheng Nonferrous"],
    ],
    ["jiangxi-copper", "Jiangxi Copper", null],
    ["grirem", "Grirem Advanced Materials", null, ["Grirem"]],
    ["ningbo-yunsheng", "Ningbo Yunsheng", null],
    ["zhong-ke-san-huan", "Zhong Ke San Huan", null, ["Zhongke Sanhuan"]],
    ["zhenghai-magnetic", "Zhenghai Magnetic Material", null, ["ZHmag"]],
    ["earth-panda", "Earth-Panda Advance Magnetic Material", null, ["Earth-Panda"]],
    ["yantai-dongxing", "Yantai Dongxing Magnetic Materials (YSM)", null, ["YSM"]],
    ["tianhe-magnetics", "Tianhe Magnetics", null],
    ["galaxy-magnets", "Galaxy Magnets", null],
    ["inovance", "Inovance", "inovance.com"],
    ["wolong-electric", "Wolong Electric Drive", null, ["Wolong"]],
    ["hechuan", "Hechuan Technology (HCFA)", null, ["HCFA"]],
    ["moons", "MOONS' Electric", null, ["MOONS'"]],
    ["leadshine", "Leadshine", "leadshine.com"],
    ["zhaowei", "Zhaowei Machinery & Electronics", null, ["Zhaowei"]],
    ["shuanghuan-driveline", "Shuanghuan Driveline", null],
    ["zd-leader", "ZD Leader", null, ["Zhongda Leader"]],
    ["laifual", "Laifual Drive", null, ["Laifual"]],
    ["beite", "Beite Technology", null],
    ["best-precision", "Best Precision Machinery", null],
    ["zwz-bearing", "ZWZ Bearing", null, ["Wafangdian Bearing"]],
    ["lyc-bearing", "LYC Bearing", null],
    ["harbin-bearing", "Harbin Bearing (HRB)", null],
    ["zhenhua-bearing", "Zhenhua Bearing", null],
    ["galbot", "Galbot", null],
    ["estun", "Estun", null],
    ["efort", "Efort", null],
    ["siasun", "Siasun", null],
    ["sanhua", "Sanhua Intelligent Controls", null, ["Sanhua"]],
    ["midea", "Midea", null],
    ["shanghai-electric", "Shanghai Electric", "shanghai-electric.com"],
    ["dobot", "Dobot", null],
    ["leju", "Leju Robotics", null, ["Leju"]],
    ["joyson", "Ningbo Joyson Electronic", null, ["Joyson"]],
    // Precision chain makers on /manufacturing?chain=precision (Schaeffler
    // is listed with the Korea makers above). GSA's own domain is unverified.
    ["rollvis", "Rollvis", "rollvis.com"],
    ["gsa", "GSA", null],
    ["ewellix", "Ewellix", "ewellix.com"],
    ["renishaw", "Renishaw", "renishaw.com"],
    ["rls", "RLS", "rls.si"],
    ["heidenhain", "HEIDENHAIN", "heidenhain.com"],
    ["ic-haus", "iC-Haus", "ichaus.de"],
    // /us (#82): US companies and their partners. Domains only where a source
    // in the dataset is the company's own site; the rest stay null.
    ["phoenix-tailings", "Phoenix Tailings", null],
    ["ramaco", "Ramaco Resources", null, ["Ramaco"]],
    ["niocorp", "NioCorp Developments", null, ["NioCorp"]],
    ["rare-element-resources", "Rare Element Resources", "rareelementresources.com"],
    ["texas-mineral-resources", "Texas Mineral Resources", null, ["TMRC"]],
    ["ucore", "Ucore Rare Metals", "ucore.com", ["Ucore"]],
    ["aclara-resources", "Aclara Resources", null, ["Aclara"]],
    ["american-rare-earths", "American Rare Earths", null],
    ["cyclic-materials", "Cyclic Materials", null],
    ["less-common-metals", "Less Common Metals", null, ["LCM"]],
    ["solvay", "Solvay", "solvay.com"],
    ["maaden", "Maaden", null, ["Ma'aden"]],
    ["meteoric-resources", "Meteoric Resources", null],
    ["sumitomo-corp", "Sumitomo Corporation", "sumitomocorp.com"],
    ["magna", "Magna International", null, ["Magna"]],
    ["usa-rare-earth", "USA Rare Earth", null, ["USAR"]],
    ["vulcan-elements", "Vulcan Elements", null],
    [
        "arnold-magnetic",
        "Arnold Magnetic Technologies",
        "arnoldmagnetics.com",
        ["Arnold"],
    ],
    ["electron-energy", "Electron Energy Corporation", "electronenergy.com"],
    ["regal-rexnord", "Regal Rexnord", "regalrexnord.com", ["Kollmorgen"]],
    ["mercedes-benz", "Mercedes-Benz", null, ["Mercedes-Benz Group"]],
    ["stellantis", "Stellantis", null],
    ["rbc-bearings", "RBC Bearings", "rbcbearings.com"],
    ["moog", "Moog", "moog.com"],
    ["curtiss-wright", "Curtiss-Wright", null, ["Exlar"]],
    ["allison-transmission", "Allison Transmission", null],
    ["skf", "SKF", null, ["Kaydon"]],
    ["foundation", "Foundation", null, ["Foundation Robotics"]],
    ["palladyne-ai", "Palladyne AI", "palladyneai.com", ["Sarcos"]],
    ["intuitive", "Intuitive Surgical", null, ["Intuitive"]],
    ["rockwell", "Rockwell Automation", null],
    ["teradyne", "Teradyne", "teradyne.com"],
    ["jabil", "Jabil", null],
    ["hd-hyundai", "HD Hyundai", null],
    // /china second batch (#80). jaka.com is cited directly; aubo-robotics.cn,
    // engineai.com.cn and guohuaintel.com are the sites named by the company's
    // EtherCAT listing or press release in the dataset. The rest stay null.
    ["jaka", "JAKA Robotics", "jaka.com", ["JAKA"]],
    ["aubo", "AUBO Robotics", "aubo-robotics.cn", ["AUBO"]],
    ["rokae", "ROKAE", null],
    ["engineai", "EngineAI", "engineai.com.cn", ["ENGINEAI"]],
    // Shenzhen joint, servo, hand and humanoid makers. Each domain is the
    // company's own site, opened for its records in this repo.
    ["tc-drive", "TC Drive", "tc-drive.com", ["Shenzhen Tongchuan Technology"]],
    ["picea", "Picea Motion", "piceamotiondrive.com", ["PICEA MOTION"]],
    ["fashion-star", "Fashion Star", "fashionstar.com.hk", ["FashionStar"]],
    ["dh-robotics", "DH-Robotics", "dh-robotics.com", ["DH Robotics"]],
    ["paxini", "PaXini", "paxini.com", ["PaXini Tech"]],
    ["rysen", "Rysen Robotics", "rysenbot.com", ["RYSEN"]],
    ["limx", "LimX Dynamics", "limxdynamics.com", ["LimX"]],
    ["astribot", "Astribot", "astribot.com"],
    ["x-square", "X Square Robot", "x2robot.com", ["X Square"]],
    ["ai2-robotics", "AI² Robotics", "ai2robotics.com", ["AI2 Robotics"]],
    ["kinetix-ai", "Kinetix AI", "kinetixai.tech"],
    ["shuzi-huaxia", "Shuzi Huaxia", "digit.com.cn"],
    ["ufactory", "UFactory", "ufactory.cc", ["UFACTORY"]],
    ["elephant-robotics", "Elephant Robotics", "elephantrobotics.com"],
    ["energize-lab", "Energize Lab", "energizelab.com"],
    ["yahboom", "Yahboom", "yahboom.net"],
    ["deep-robotics", "Deep Robotics", "deeprobotics.cn", ["DEEP Robotics"]],
    ["wuzhou-xinchun", "Wuzhou Xinchun", null],
    ["guohua", "Guohua Intelligent", "guohuaintel.com", ["Guohua Intelligence"]],
    ["byd", "BYD", null],
    ["geely", "Geely Holding", null, ["Geely"]],
    ["dongfeng-liuzhou", "Dongfeng Liuzhou Motor", null],
    // Legged-robot makers (companies/legged). Neither domain is backed by a
    // company-site source in the dataset yet, so both stay null (monogram);
    // deeprobotics.cn above is DEEP Robotics' own site, cited in the registry.
    ["ghost-robotics", "Ghost Robotics", null, ["Ghost"]],
    ["lig-nex1", "LIG Nex1", null, ["LIG Defense & Aerospace"]],
    ["ly-itech", "LY iTech", null, ["Lingyi iTech"]],
    ["minth", "Minth Group", "minthgroup.com", ["Minth"]],
    // /taiwan. A domain is set only where a cited source is the company's own site.
    ["hiwin", "HIWIN", "hiwin.com", ["HIWIN Technologies"]],
    ["hiwin-mikrosystem", "Hiwin Mikrosystem", null],
    ["tbi-motion", "TBI Motion", null],
    ["pmi", "PMI", null, ["Precision Motion Industries"]],
    ["chieftek", "Chieftek Precision", null, ["cpc"]],
    ["apex-dynamics", "Apex Dynamics", null],
    ["hota", "Hota Industrial", null, ["Hota"]],
    ["main-drive", "Main Drive", null],
    ["turvo", "Turvo International", null, ["Turvo"]],
    ["liming", "Li Ming Machinery", null, ["Liming"]],
    ["sesame-motor", "Sesame Motor", null],
    ["tung-pei-industrial", "Tung Pei Industrial", null, ["TPI"]],
    ["teco", "TECO Electric & Machinery", "teco.com.tw", ["TECO"]],
    ["fukuta", "Fukuta", null],
    ["delta-electronics", "Delta Electronics", "deltaww.com"],
    ["china-steel", "China Steel", null],
    ["sinbon", "Sinbon Electronics", null, ["Sinbon"]],
    [
        "mirdc",
        "MIRDC",
        null,
        ["Metal Industries Research & Development Centre (MIRDC)"],
    ],
    ["itri", "ITRI", null, ["Industrial Technology Research Institute (ITRI)"]],
    ["mirle", "Mirle Automation", null, ["Mirle"]],
    ["hon-hai", "Hon Hai (Foxconn)", null, ["Foxconn", "Hon Hai"]],
    ["quanta-computer", "Quanta Computer", null, ["Quanta"]],
    ["catl", "CATL", null],
    ["faw-volkswagen", "FAW-Volkswagen", null],
    // /germany, /switzerland and /uk. A domain is set only where a cited source
    // is the company's own site or names it; the rest stay null (monogram).
    ["remloy", "Remloy", null, ["Heraeus Remloy"]],
    ["magnetfabrik-bonn", "Magnetfabrik Bonn", "magnetfabrik.de"],
    ["ms-schramberg", "MS-Schramberg", null],
    ["aurubis", "Aurubis", "aurubis.com"],
    ["elektrisola", "Elektrisola", "elektrisola.com"],
    ["thyssenkrupp-steel", "thyssenkrupp Steel", "thyssenkrupp-steel.com"],
    ["siemens", "Siemens", "siemens.com"],
    ["beckhoff", "Beckhoff Automation", "beckhoff.com", ["Beckhoff"]],
    ["faulhaber", "FAULHABER", "faulhaber.com"],
    ["dunkermotoren", "Dunkermotoren", null],
    ["tq-robodrive", "TQ-RoboDrive", "tq-group.com", ["TQ-Group"]],
    ["synapticon", "Synapticon", "synapticon.com"],
    ["wittenstein", "WITTENSTEIN", "wittenstein.de"],
    ["neugart", "Neugart", "neugart.com"],
    ["sew-eurodrive", "SEW-EURODRIVE", "sew-eurodrive.com", ["SEW"]],
    ["bosch-rexroth", "Bosch Rexroth", "boschrexroth.com"],
    ["igus", "igus", "igus.eu"],
    ["emag", "EMAG", "emag.com"],
    ["junker", "JUNKER", "junker-group.com"],
    ["kapp-niles", "KAPP NILES", null],
    [
        "liebherr-verzahntechnik",
        "Liebherr-Verzahntechnik",
        "liebherr.com",
        ["Liebherr"],
    ],
    ["schunk", "SCHUNK", "schunk.com"],
    ["bosch", "Bosch", "bosch.com"],
    ["neura-robotics", "NEURA Robotics", "neura-robotics.com", ["NEURA"]],
    ["agile-robots", "Agile Robots", "agile-robots.com"],
    ["fruitcore-robotics", "fruitcore robotics", "fruitcore-robotics.com"],
    ["etel", "ETEL", null],
    ["sonceboz", "Sonceboz", null],
    ["stmicroelectronics", "STMicroelectronics", "st.com"],
    ["gudel", "Güdel", "gudel.com"],
    ["schneeberger", "SCHNEEBERGER", "schneeberger.com"],
    ["reishauer", "Reishauer", null],
    ["klingelnberg", "Klingelnberg", "klingelnberg.com"],
    ["affolter", "Affolter Group", "affoltergroup.ch"],
    ["diametal", "DIAMETAL", "diametal.com"],
    ["bossard", "Bossard", "bossard.com"],
    ["mimic-robotics", "mimic", "mimicrobotics.com", ["mimic robotics"]],
    ["hexagon", "Hexagon", "hexagon.com", ["Hexagon Robotics"]],
    ["softbank", "SoftBank Group", "group.softbank", ["SoftBank"]],
    ["ionic-technologies", "Ionic Technologies", "ionictechnologies.com"],
    ["hypromag", "HyProMag", null],
    ["yasa", "YASA", "yasa.com"],
    ["advanced-electric-machines", "Advanced Electric Machines", null],
    ["reliance-precision", "Reliance Precision", "reliance.co.uk"],
    ["holroyd", "Holroyd Precision", null],
    ["humanoid", "Humanoid", "thehumanoid.ai"],
    ["shadow-robot", "Shadow Robot", "shadowrobot.com", ["Shadow"]],
    ["cmr-surgical", "CMR Surgical", "cmrsurgical.com"],
    ["engineered-arts", "Engineered Arts", null],
    // /canada
    ["saskatchewan-research-council", "Saskatchewan Research Council", "src.sk.ca"],
    ["torngat-metals", "Torngat Metals", null],
    ["defense-metals", "Defense Metals", null],
    ["geomega", "Geomega Resources", "ressourcesgeomega.ca", ["Geomega"]],
    ["vital-metals", "Vital Metals", null],
    ["realloys", "REalloys", "realloys.com"],
    ["ontario-drive-gear", "Ontario Drive & Gear", null],
    ["robust-gear", "Robust Gear & Industries", null],
    ["imsystems", "IMSystems", null],
    ["exonetik", "Exonetik", null],
    ["zaber", "Zaber Technologies", "zaber.com", ["Zaber"]],
    ["forcen", "Forcen", null],
    ["haply-robotics", "Haply Robotics", "haply.co"],
    ["linamar", "Linamar", "linamar.com"],
    ["kinova", "Kinova", "kinovarobotics.com"],
    ["mecademic", "Mecademic", "mecademic.com"],
    ["vention", "Vention", null],
    ["clearpath", "Clearpath Robotics", "clearpathrobotics.com", ["Clearpath"]],
    ["axibo", "Axibo", null],
    ["mirsee", "Mirsee Robotics", null],
    // /france. Pollen Robotics is already listed above.
    ["carester", "Carester", null],
    ["magreesource", "MagREEsource", null],
    ["orano", "Orano", "orano.group"],
    ["brazilian-rare-earths", "Brazilian Rare Earths", null],
    ["lindian-resources", "Lindian Resources", null, ["Lindian"]],
    ["viridis", "Viridis Mining and Minerals", null, ["Viridis"]],
    ["crouzet", "Crouzet", "crouzet.com"],
    ["cedrat-technologies", "Cedrat Technologies", "cedrat-technologies.com"],
    ["redex", "Redex", null],
    ["kalysta", "KALYSTA Actuation", null, ["KALYSTA"]],
    ["staubli", "Stäubli", "staubli.com"],
    ["wandercraft", "Wandercraft", null],
    ["niryo", "Niryo", "niryo.com"],
    ["uma", "UMA", null],
    // /italy, by the same domain rule.
    ["itelyum", "Itelyum Regeneration", null, ["Itelyum"]],
    ["arvedi", "Arvedi", null],
    ["eurogroup-laminations", "EuroGroup Laminations", null],
    ["irce", "IRCE", null],
    ["marsilli", "Marsilli", null],
    ["tecnomatic", "Tecnomatic", null],
    ["laboratorio-elettrofisico", "Laboratorio Elettrofisico", null],
    ["phase-motion-control", "Phase Motion Control", null],
    ["motor-power-company", "Motor Power Company", null],
    ["mini-motor", "Mini Motor", null],
    ["lika", "Lika Electronic", null, ["Lika"]],
    ["seco", "SECO", null],
    ["bonfiglioli", "Bonfiglioli", "bonfiglioli.com"],
    ["rossi", "Rossi", "rossi.com"],
    ["varvel", "Varvel", null],
    ["reggiana-riduttori", "Reggiana Riduttori", null],
    ["motovario", "Motovario", null],
    ["servotecnica", "Servotecnica", "servotecnica.com"],
    ["umbragroup", "Umbragroup", null],
    ["automationware", "AutomationWare", null],
    ["comau", "Comau", "comau.com"],
    ["iit", "Istituto Italiano di Tecnologia", "iit.it", ["IIT"]],
    ["generative-bionics", "Generative Bionics", null],
    ["oversonic", "Oversonic Robotics", "oversonicrobotics.com", ["Oversonic"]],
    ["sir-robotics", "SIR Robotics", null],
    ["qbrobotics", "qbrobotics", null],
    ["prensilia", "Prensilia", null],
    ["bionit-labs", "BionIT Labs", null],
];

// Companies behind the /investors deals (src/investors.ts COMPANIES).
const PORTFOLIO: Row[] = [
    ["salient", "Salient Motion", "salientmotion.com"],
    ["clearmotion", "ClearMotion", "clearmotion.com"],
    ["mind", "Mind Robotics", "mindrobotics.com"],
    ["robco", "RobCo", "robco.de"],
    ["anybotics", "ANYbotics", "anybotics.com"],
    ["proception", "Proception", "proception.ai"],
    ["robotiq", "Robotiq", "robotiq.com"],
    ["minerva", "Minerva Humanoids", "minervahumanoids.com"],
    ["standardbots", "Standard Bots", "standardbots.com"],
    ["cobot", "Collaborative Robotics", "co.bot"],
    ["sunday", "Sunday Robotics", "sunday.ai"],
    ["botco", "The Bot Company", "bot.co"],
    ["theker", "THEKER", "theker.ai"],
    ["dyna", "Dyna Robotics", "dyna.co"],
    ["genesis", "Genesis AI", "genesis.ai"],
    ["rhoda", "Rhoda AI", "rhoda.ai"],
    ["thirdwave", "Third Wave Automation", "thirdwave.ai"],
    ["icon", "ICON", "iconbuild.com"],
];

// Venture funds (src/investors.ts FUNDS) and startup lead investors.
const INVESTORS: Row[] = [
    ["a16z", "a16z", "a16z.com", ["Andreessen Horowitz"]],
    ["founders-fund", "Founders Fund", "foundersfund.com"],
    ["lux", "Lux", "luxcapital.com", ["Lux Capital"]],
    ["menlo-ventures", "Menlo", "menlovc.com", ["Menlo Ventures"]],
    ["nea", "NEA", "nea.com"],
    ["lightspeed", "Lightspeed", "lsvp.com"],
    ["sequoia", "Sequoia", "sequoiacap.com", ["Sequoia Capital"]],
    ["bessemer", "Bessemer", "bvp.com", ["Bessemer Venture Partners"]],
    ["first-round", "First Round", "firstround.com", ["First Round Capital"]],
    ["battery", "Battery", "battery.com", ["Battery Ventures"]],
    ["kleiner-perkins", "Kleiner Perkins", "kleinerperkins.com"],
    ["accel", "Accel", "accel.com"],
    ["redpoint", "Redpoint", "redpoint.com"],
    ["bain-capital-ventures", "Bain Capital Ventures", "baincapitalventures.com"],
    ["general-catalyst", "General Catalyst", "generalcatalyst.com"],
    ["benchmark", "Benchmark", "benchmark.com"],
    ["coatue", "Coatue", "coatue.com"],
    ["greenoaks", "Greenoaks", "greenoaks.com"],
    ["spark", "Spark", "sparkcapital.com", ["Spark Capital"]],
    ["crv", "CRV", "crv.com"],
    ["khosla", "Khosla", "khoslaventures.com", ["Khosla Ventures"]],
    ["norwest", "Norwest", "norwest.com", ["Norwest Venture Partners"]],
    ["thrive", "Thrive", "thrivecap.com", ["Thrive Capital"]],
    ["usv", "USV", "usv.com", ["Union Square Ventures"]],
    ["ribbit", "Ribbit", "ribbitcap.com", ["Ribbit Capital"]],
    ["index", "Index", "indexventures.com", ["Index Ventures"]],
    ["greylock", "Greylock", "greylock.com"],
    ["8vc", "8VC", "8vc.com"],
    ["ivp", "IVP", "ivp.com"],
    ["greycroft", "Greycroft", "greycroft.com"],
    // 燈 (Akari Inc.), Aster's largest shareholder since Sep 2026; domain unverified.
    ["akari", "Akari", null],
    // Lead investors of the robot-actuator startups added Nov 2026; domains unverified.
    ["addor-capital", "Addor Capital", null],
    ["beijing-ai-fund", "Beijing AI Industry Investment Fund", null],
    ["huatai-zijin", "Huatai Zijin", null],
    ["cowin-capital", "Cowin Capital", null],
    ["shunwei", "Shunwei Capital", null],
    ["htgf", "HTGF", null, ["High-Tech Gründerfonds"]],
    ["aria", "ARIA", null, ["Advanced Research and Invention Agency"]],
    ["eic", "European Innovation Council", null],
    ["us-army", "US Army", null],
    ["hongshan", "HongShan", null, ["HongShan Seed"]],
    ["futureplay", "Futureplay", null],
    ["younick-mint", "YouNick Mint", null],
];

// Affiliations of the people on /people (src/people/orgs.ts) not listed
// above, keyed by the org id. Domains are each org's own site as cited in
// that registry; the Association of China Rare Earth Industry has no verified
// site of its own, so it stays a monogram.
const PEOPLE_ORGS: Row[] = [
    ["sereact", "Sereact", "sereact.ai"],
    ["mit", "MIT", "mit.edu", ["Massachusetts Institute of Technology"]],
    ["notre-dame", "University of Notre Dame", "nd.edu"],
    ["mpi-is", "Max Planck Institute for Intelligent Systems", "is.mpg.de"],
    ["ut-dallas", "UT Dallas", "utdallas.edu"],
    ["oregon-state", "Oregon State University", "oregonstate.edu"],
    ["dlr", "DLR", "dlr.de"],
    ["mbzuai", "MBZUAI", "mbzuai.ac.ae"],
    ["science-tokyo", "Institute of Science Tokyo", "isct.ac.jp"],
    ["kaist", "KAIST", "kaist.ac.kr"],
    ["ihmc", "IHMC", "ihmc.us"],
    ["rai-institute", "RAI Institute", "rai-inst.com"],
    ["toyota-research-institute", "Toyota Research Institute", "tri.global"],
    ["meta", "Meta", "meta.com"],
    ["persona-ai", "Persona AI", "personainc.ai"],
    ["clone-robotics", "Clone Robotics", "clonerobotics.com"],
    ["general-motors", "General Motors", "gm.com", ["GM"]],
    ["vac", "VACUUMSCHMELZE (VAC)", "vacuumschmelze.com", ["eVAC Magnetics"]],
    ["energy-fuels", "Energy Fuels", "energyfuels.com"],
    ["adamas", "Adamas Intelligence", "adamasintel.com"],
    ["csis", "CSIS", "csis.org"],
    ["ames-lab", "Ames National Laboratory (CMI)", "ameslab.gov"],
    ["iea", "IEA", "iea.org", ["International Energy Agency"]],
    ["china-rare-earth-assoc", "Association of China Rare Earth Industry", null],
    ["benchmark-minerals", "Benchmark Mineral Intelligence", "benchmarkminerals.com"],
    ["u-montana", "University of Montana", "umt.edu"],
    ["colorado-mines", "Colorado School of Mines", "mines.edu"],
];

const host = (url: string): string => new URL(url).hostname.replace(/^www\./, "");

// /startups rows carry their own site and, usually, a self-hosted logo. A
// startup the catalog already lists as a maker (RobStride, MyActuator) keeps
// that entry, so ids stay unique.
const MAKER_IDS = new Set(MAKERS.map(([id]) => id));
const STARTUP_ENTRIES: BrandEntry[] = STARTUPS.filter((s) => !MAKER_IDS.has(s.id)).map(
    (s) => ({
        id: s.id,
        name: s.name,
        domain: s.url ? host(s.url) : null,
        ...(s.logo ? { logo: s.logo } : {}),
    }),
);

// Official marks served from frontend/public/logos/brands, each with the page
// it came from (company site, its GitHub org, Wikimedia or simple-icons). They
// win over the logo provider, so these render without a provider token.
const SELF_HOSTED = new Map(
    (
        selfHosted as (Pick<BrandEntry, "id" | "tile" | "minSize" | "initials"> & {
            logo: string;
        })[]
    ).map((r) => [r.id, r]),
);

// Dark logos that need a pale tile to read on black (checked by eye).
const LIGHT_TILE = new Set(["ivp", "benchmark"]);

const fromRow = ([id, name, domain, aliases]: Row): BrandEntry => {
    const own = SELF_HOSTED.get(id);
    return {
        id,
        name,
        domain,
        ...(aliases ? { aliases } : {}),
        ...(own ? { logo: own.logo } : {}),
        ...(own?.minSize ? { minSize: own.minSize } : {}),
        ...(own?.initials ? { initials: own.initials } : {}),
        ...(LIGHT_TILE.has(id) || own?.tile === "light"
            ? { tile: "light" as const }
            : {}),
    };
};

export const BRANDS: BrandEntry[] = [
    ...STARTUP_ENTRIES,
    ...[
        ...MAKERS,
        ...ROBOT_MAKERS,
        ...HUMANOID_MAKERS,
        ...SUPPLY_CHAIN,
        ...PORTFOLIO,
        ...INVESTORS,
        ...PEOPLE_ORGS,
    ].map(fromRow),
];

// Lowercase, drop a parenthetical ("Robotis (Dynamixel)"), collapse punctuation.
export function normalizeBrand(name: string): string {
    return name
        .toLowerCase()
        .replace(/\s*\(.*?\)\s*/g, " ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

const INDEX = new Map<string, BrandEntry>();
for (const b of BRANDS) {
    for (const key of [b.id, b.name, ...(b.aliases ?? [])]) {
        const k = normalizeBrand(key);
        // Non-Latin spellings normalise to "", which would match any blank name.
        if (k && !INDEX.has(k)) INDEX.set(k, b);
    }
}

// Resolve an id or any dataset spelling to its entry: exact id or name first,
// then the catalog's canonical maker name ("CubeMars (T-Motor)" -> CubeMars).
export function resolveBrand(nameOrId: string): BrandEntry | undefined {
    return (
        INDEX.get(normalizeBrand(nameOrId)) ??
        INDEX.get(normalizeBrand(canonicalBrand(nameOrId)))
    );
}

// Who built a part, from its catalog brand: a rebadged product names its OEM
// ("Waveshare (Feetech OEM)" -> "Feetech"). Use it for an actuator's logo;
// resolveBrand keeps naming the company that sells it.
export function makerOf(brand: string): string {
    const maker = /\((.+) OEM\)/.exec(brand)?.[1] ?? brand;
    return resolveBrand(maker)?.name ?? maker;
}

// Up to two initials for the monogram fallback ("Harmonic Drive" -> "HD").
export function brandInitials(name: string): string {
    const words = name
        .replace(/\s*\(.*?\)\s*/g, " ")
        .split(/[\s/-]+/)
        .filter(Boolean);
    const first = words[0] ?? "";
    const letters =
        words.length > 1 ? words.map((w) => w[0]).join("") : first.slice(0, 2);
    return letters.slice(0, 2).toUpperCase();
}

const TOKEN = /^pk_[A-Za-z0-9_-]{4,128}$/;
const DOMAIN = /^[a-z0-9.-]+\.[a-z]{2,}$/;

export type LogoTheme = "dark" | "light";

// The one place that knows the logo provider: Logo.dev's image CDN, hotlinked
// (never downloaded or committed). `retina` serves 2x pixels for HiDPI, and
// `fallback=404` makes a missing logo an error so the caller draws a monogram.
// The token is Logo.dev's publishable key (pk_...), public by design.
export function logoUrl(
    domain: string,
    size: number,
    token: string,
    theme: LogoTheme = "dark",
): string | null {
    if (!TOKEN.test(token) || !DOMAIN.test(domain)) return null;
    const q = new URLSearchParams({
        token,
        size: String(Math.round(size)),
        format: "png",
        theme,
        retina: "true",
        fallback: "404",
    });
    return `https://img.logo.dev/${domain}?${q}`;
}
