import { ACTUATORS } from "../../src/catalog";

// What the snapshot reads: every catalog actuator with a product_url. An
// override can point at another page, pin a variant (a substring of the
// variant title), give a CSS selector for the price element, or skip a page
// with a reason (shown in the PR). Add one when a weekly PR reports a wrong
// variant or a page whose price the generic extractors miss.

export interface Override {
    url?: string;
    variant?: string;
    selector?: string;
    skip?: string;
    // Older product URLs for the Wayback back-fill.
    oldUrls?: string[];
}

// Seeed Studio lists the same actuator once per warehouse at different prices.
// The hints are whole titles, so a renamed offer goes to review.
export const OVERRIDES: Record<string, Override> = {
    "robstride-00": {
        variant: "RobStride 00 QDD Actuator Module - 14 N.m China Warehouse",
    },
    "robstride-01": {
        variant: "RobStride 01 QDD Actuator Module - 17 N.m China Warehouse",
    },
    "robstride-03": {
        variant: "RobStride 03 QDD Actuator Module - 60 N.m China Warehouse",
    },
    "robstride-04": {
        variant: "RobStride 04 QDD Actuator Module - 120 N.m China Warehouse",
    },
    "damiao-dm-j4340p-2ec": {
        variant:
            "Damiao 4340P Actuator Motor, CAN, OpenArm, ROS2, Python, C++ China Warehouse",
    },
    "unitree-go-m8010-6": { variant: "GO-M8010-6 Motor * 1" },
    // Feetech's own pages show no price. Both shop pages also sell other
    // variants or a debug-board bundle.
    "feetech-sts3250": {
        url: "https://aifitlab.com/products/feetech-sts3250-servo-motor",
        variant: "ST-3250-C002 Motor (Without Bracket)",
    },
    "feetech-sts3215": {
        url: "https://aifitlab.com/products/feetech-sts3215-servo-motor",
        variant: "ST-3215-C018(12V30KG)",
    },
    // First row of the quantity table: 1 to 4 pieces.
    "maxon-ec-frameless-90-flat-260w": {
        selector: "tbody tr:first-child td.unitPrice",
    },
    // The maker's shop. Its page metadata carries the 50-piece price, so the
    // selector reads the first row (up to 10 pieces).
    "tq-robodrive-ilm85x26": {
        url: "https://robodriveshop.tq-group.com/en/ILM85x26-VSS/304397-286842",
        selector: ".product-block-prices-body tr:first-child td",
    },
};

// Pages with no price by nature (spec sheets, documentation, news). None gave
// a price in any weekly run from 2026-11-16 to 2026-12-28, and the catalog has
// no price for these actuators either. Keyed by URL, so a new product_url in
// the catalog is read again without an edit here. The Wayback back-fill does
// not use this list.
const SPEC_PAGE = "manufacturer spec page, no list price";
const SHOWROOM_PAGE = "reseller showroom page, no list price";

export const NO_PRICE_PAGES: Record<string, string> = {
    "https://www.nabtesco.de/en/product/rv-42n": SPEC_PAGE,
    "https://www.unitree.com/h1/": "robot product page, no price for the joint motor",
    "https://docs.robotis.com/docs/dxl/model_reference/pro_series/pro_h_series/h54-200-s500-r/":
        "documentation page of a discontinued model",
    "https://www.hackster.io/news/innfos-unveils-a-modular-robotic-arm-driven-by-sca-actuators-e436f9b29823":
        "news article",
    "https://www.spinea.com/en/products/drivespin/standard/ds110": SPEC_PAGE,
    "https://www.atarrobot.com/cycloidal-robot/arc-serie/Arc-cycloidal-joint-actuators.html":
        SPEC_PAGE,
    "https://www.alliedmotion.com/brushless-motors/brushless-direct-drive-torque-motors/megaflux-frameless-direct-drive-torque-motors/":
        SPEC_PAGE,
    "https://harmonicdrive.de/en/products/servo-actuators-with-hollow-shaft/cha":
        SPEC_PAGE,
    "https://www.gigager.net/showroom/leaderdrive-lhs-i-series-harmonic-drive-speed-reducer-for-high-precision.html":
        SHOWROOM_PAGE,
    "https://www.gigager.net/showroom/leaderdrive-lhd-series-harmonic-drive-speed-reducer-for-robot-arms.html":
        SHOWROOM_PAGE,
    "https://www.nidec-dtc.com/product/wpg-gearhead/": SPEC_PAGE,
    "https://www.nidec-dtc.com/product/srh-series-wpu-srh-bd/": SPEC_PAGE,
    "https://solution.mabuchi-motor.com/en/products/iaib_series/iaib_a3bza": SPEC_PAGE,
    "https://solution.mabuchi-motor.com/products/iaib_series/iaib_b4bza": SPEC_PAGE,
    "https://solution.mabuchi-motor.com/products/iaib_series/iaib_c5bza": SPEC_PAGE,
    "https://solution.mabuchi-motor.com/products/iaib_series/iaib_d5bza": SPEC_PAGE,
    "https://product.minebeamitsumi.com/en/product/category/rotary/brushless/frameless/index.html":
        SPEC_PAGE,
};

export interface Target {
    actuatorId: string;
    name: string;
    url: string;
    catalogUsd: number | null;
    override: Override;
}

// Every target, or those named in only; an id that names no actuator with a
// product page is an error, so a typo does not run nothing.
export function targets(only?: string[]): Target[] {
    if (only) {
        const known = new Set(ACTUATORS.filter((a) => a.product_url).map((a) => a.id));
        const unknown = only.filter((id) => !known.has(id));
        if (unknown.length)
            throw new Error(
                `no catalog actuator with a product page: ${unknown.join(", ")}`,
            );
    }
    return ACTUATORS.filter((a) => a.product_url && (!only || only.includes(a.id))).map(
        (a) => {
            const override = OVERRIDES[a.id] ?? {};
            return {
                actuatorId: a.id,
                name: `${a.brand} ${a.name}`,
                url: override.url ?? (a.product_url as string),
                catalogUsd: a.price_usd,
                override,
            };
        },
    );
}
