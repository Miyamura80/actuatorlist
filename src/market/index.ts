// The market for robot actuators, shared by the /market page, its markdown
// twin, the REST API and the MCP tool. Relative imports only: the browser
// bundle reuses this module.

export { MARKET_PATH } from "./path";
export const MARKET_AS_OF = "December 2026";

export * from "./bottom-up";
export * from "./charts";
export { FACTS } from "./facts";
export * from "./flows";
export * from "./ai-robotics";
export * from "./arms";
export * from "./growth";
export { SOURCES, sourceNumber } from "./sources";
export { MARKET_SPLITS, type MarketSplit } from "./splits";
export { FACTORY_PRICE, PRICE_CHECK, RV_NOTE, jointUsd } from "./prices";
export {
    exactCount,
    exactUsd,
    formatCount,
    formatTimes,
    formatUsd,
    roughUsd,
} from "./format";
