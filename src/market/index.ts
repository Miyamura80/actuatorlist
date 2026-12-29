// The market for robot actuators, shared by the /market page, its markdown
// twin, the REST API and the MCP tool. Relative imports only: the browser
// bundle reuses this module.

export { MARKET_PATH } from "./path";
export const MARKET_AS_OF = "December 2026";

export * from "./charts";
export { FACTS } from "./facts";
export * from "./flows";
export { SOURCES, sourceNumber } from "./sources";
export { MARKET_SPLITS } from "./splits";
export { exactCount, exactUsd, formatCount, formatUsd } from "./format";
