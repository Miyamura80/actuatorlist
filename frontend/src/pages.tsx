import type { ComponentType } from "react";
import { type PageKey, pageKeyOf } from "../../src/page-routes";
import { loadChunk } from "./lib/chunk-reload";

export type PageComponent = ComponentType<{ menuOpen: boolean }>;

// "/actuators/<id>" to its id. Malformed percent-encoding falls back to the
// raw value, which shows the missing-actuator state.
function actuatorId(path: string): string {
    const raw = path.slice("/actuators/".length);
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
}

const home = () => import("./App").then((m) => m.default);

// Every page in its own chunk. frontend/page-chunks.ts names the same modules
// for the build's preload list; tests/three-bundle.test.ts keeps them in step.
const LOADERS: Record<PageKey, (path: string) => Promise<PageComponent>> = {
    home,
    robots: () => import("./pages/Home").then((m) => m.Home),
    actuators: () => import("./GalleryRoot").then((m) => m.ActuatorsPage),
    actuator: (path) =>
        import("./pages/actuator/ActuatorPage").then(({ ActuatorPage }) => {
            const id = actuatorId(path);
            return ({ menuOpen }) => <ActuatorPage id={id} menuOpen={menuOpen} />;
        }),
    compare: () => import("./pages/Compare").then((m) => m.Compare),
    agents: () => import("./pages/Agents").then((m) => m.Agents),
    armTorque: () => import("./pages/ArmTorqueCalculator").then((m) => m.ArmTorqueCalculator),
    motorTorque: () => import("./pages/MotorTorqueCalculator").then((m) => m.MotorTorqueCalculator),
    humanoidGuide: () => import("./pages/HumanoidGuide").then((m) => m.HumanoidGuide),
    startups: () => import("./pages/Startups").then((m) => m.Startups),
    investors: () => import("./pages/Investors").then((m) => m.Investors),
    humanoids: () => import("./pages/humanoids/Humanoids").then((m) => m.Humanoids),
    contributors: () => import("./pages/Contributors").then((m) => m.Contributors),
    people: () => import("./pages/people/People").then((m) => m.People),
    openSource: () => import("./pages/open-source/OpenSource").then((m) => m.OpenSource),
    sdk: () => import("./pages/sdk/Sdk").then((m) => m.Sdk),
    trends: () => import("./pages/trends/Trends").then((m) => m.Trends),
    market: () => import("./pages/market/Market").then((m) => m.Market),
    prices: () => import("./pages/prices/Prices").then((m) => m.Prices),
    patents: () => import("./pages/patents/Patents").then((m) => m.Patents),
    benchmarks: () => import("./pages/benchmarks/Benchmarks").then((m) => m.Benchmarks),
    heat: () => import("./pages/heat/HeatCurves").then((m) => m.HeatCurves),
    hub: () => import("./pages/supply-chain/hub/Hub").then((m) => m.Hub),
    cnc: () => import("./pages/supply-chain/cnc/Cnc").then((m) => m.Cnc),
    lab: () => import("./pages/supply-chain/SupplyChainLab").then((m) => m.SupplyChainLab),
    policy: () => import("./pages/supply-chain/policy/Policy").then((m) => m.Policy),
    metals: () => import("./pages/supply-chain/metals/Metals").then((m) => m.Metals),
    metalMarket: () => import("./pages/supply-chain/metals/MetalMarket").then((m) => m.MetalMarket),
    metalStartups: () => import("./pages/supply-chain/metals/Startups").then((m) => m.MetalStartups),
    metalInvestors: () => import("./pages/supply-chain/metals/Investors").then((m) => m.MetalInvestors),
    metalRegion: (path) => import("./pages/supply-chain/metals/RegionRoute").then((m) => m.metalRegionRoute(path) ?? home()),
    manufacturing: () => import("./pages/supply-chain/manufacturing/Manufacturing").then((m) => m.Manufacturing),
    bom: () => import("./pages/supply-chain/bom/Bom").then((m) => m.Bom),
    idiot: () => import("./pages/supply-chain/idiot/Idiot").then((m) => m.Idiot),
    alts: () => import("./pages/supply-chain/alts/Alts").then((m) => m.Alts),
    country: (path) => import("./pages/supply-chain/country/CountryRoute").then((m) => m.countryRoute(path) ?? home()),
};

// The page a path shows; a path the app does not know shows the home page.
export function loadPage(path: string): Promise<PageComponent> {
    return loadChunk(() => LOADERS[pageKeyOf(path) ?? "home"](path));
}
