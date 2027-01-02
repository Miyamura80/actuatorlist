// CNC machine demand and makers, shared by /sc/cnc, its markdown twin and the
// citation audit. Relative imports only: the browser bundle reuses this module.

export { CNC_PATH } from "../../paths";
export const CNC_AS_OF = "2027-01-02";
export const CNC_TITLE = "CNC machines";
export const CNC_LEDE =
    "The machines that cut the gears, screws and housings inside robot joints.";
export const CNC_READ_NOTE =
    "We read these figures in web search results and have not checked them against the full documents.";

export * from "./demand";
export * from "./makers";
export * from "./money";
export { type CncSourceId, SOURCES, sourceNumber } from "./sources";
