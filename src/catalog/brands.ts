// Provider (brand) identity: canonical names, and the color of a brand's
// monogram tile. Charts do not encode the maker in color (BRAND.md).

const CANON: [string, string][] = [
    ["cubemars", "CubeMars"],
    ["t-motor", "CubeMars"],
    ["unitree", "Unitree"],
    ["robotis", "Robotis"],
    ["dynamixel", "Robotis"],
    ["myactuator", "MyActuator"],
    ["robstride", "RobStride"],
    ["steadywin", "Steadywin"],
    ["waveshare", "Waveshare"],
    ["feetech", "Feetech"],
    ["harmonic drive", "Harmonic Drive"],
    ["mjbots", "mjbots"],
    ["odrive", "ODrive"],
    ["leaderdrive", "Leaderdrive"],
    ["damiao", "DAMIAO"],
    ["nidec", "Nidec"],
    ["xiaomi", "Xiaomi"],
    ["hiwonder", "Hiwonder"],
    ["innfos", "INNFOS"],
    ["ipower", "iPower"],
    ["nabtesco", "Nabtesco"],
    ["spinea", "Spinea"],
    ["maxon", "maxon"],
    ["tq-systems", "TQ-Systems"],
    ["allied", "Allied Motion"],
    ["trampa", "VESC / Trampa"],
    ["vesc", "VESC / Trampa"],
    ["trinamic", "Trinamic"],
    ["lkm", "LKMTech"],
    ["atar", "ATAR"],
];

export function canonicalBrand(brand: string): string {
    const b = brand.toLowerCase();
    for (const [needle, name] of CANON) if (b.includes(needle)) return name;
    return brand.replace(/\s*\(.*\)\s*/g, "").trim();
}

export const OTHER_COLOR = "#8b95a1";

// Distinct mid-tone colors for the brands that appear more than once.
export const BRAND_COLORS: Record<string, string> = {
    Robotis: "#4a9fd8",
    CubeMars: "#d9703f",
    MyActuator: "#8f7fe0",
    RobStride: "#4fa877",
    Steadywin: "#c9a63a",
    Feetech: "#d46a63",
    "Harmonic Drive": "#3aa5bd",
    mjbots: "#d17a9c",
    ODrive: "#8fb04a",
    Leaderdrive: "#3fae94",
    Unitree: "#b98ad0",
    Waveshare: "#6fa6cf",
    DAMIAO: "#d08a45",
    Nidec: "#cf8580",
};

export function colorForBrand(brand: string): string {
    return BRAND_COLORS[canonicalBrand(brand)] ?? OTHER_COLOR;
}
