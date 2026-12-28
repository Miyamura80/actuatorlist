import type { ShareKey } from "../../../../src/supply-chain/concentration";

// Country colour for share visuals (bars, waffles). Bright on black, never
// the status red or green; the unattributed rest stays grey, kept at 3:1
// against black so it still reads as a share.
export const COUNTRY_COLOR: Partial<Record<ShareKey, string>> = {
    CN: "#d9703f",
    US: "#4a9fd8",
    JP: "#d17a9c",
    KR: "#8f7fe0",
    AU: "#c9a63a",
    MM: "#8fb04a",
    TH: "#3fae94",
    CD: "#b98ad0",
    ID: "#2fa8a8",
};
export const COUNTRY_FALLBACK = "#8b95a1";
export const OTHER_COLOR = "#6b6b6b";
