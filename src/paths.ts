// Page paths, apart from the data behind them: the browser's shared bundle
// (router, header, link preloading) reads these without pulling in a dataset.
// Each data module re-exports its own path for server code.

export const STARTUPS_PATH = "/startups";
export const INVESTORS_PATH = "/investors";
export const HUMANOIDS_PATH = "/humanoids";
export const CONTRIBUTORS_PATH = "/contributors";
export const PEOPLE_PATH = "/people";
export const OPEN_SOURCE_PATH = "/open-source";
export const SDK_PATH = "/sdk";
export const TRENDS_PATH = "/trends";
export const PRICES_PATH = "/prices";
export const BENCHMARKS_PATH = "/benchmarks";
export const HEAT_PATH = "/heat";
export const ARM_TORQUE_PATH = "/tools/robot-arm-torque-calculator";
export const MOTOR_TORQUE_PATH = "/tools/motor-torque-calculator";
export const HUMANOID_GUIDE_PATH = "/guides/humanoid-robot-actuators";

export const SC_PATH = "/sc";
export const CNC_PATH = `${SC_PATH}/cnc`;
export const LAB_PATH = "/lab/supply-chain";
export const POLICY_PATH = "/policy";
export const METALS_PATH = "/metals";
export const METAL_MARKET_PATH = `${METALS_PATH}/market`;
export const METAL_STARTUPS_PATH = `${METALS_PATH}/startups`;
export const METAL_INVESTORS_PATH = `${METALS_PATH}/investors`;
// Singular form, redirected to the page above.
export const METAL_INVESTORS_ALIAS = `${METALS_PATH}/investor`;
