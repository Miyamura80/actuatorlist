import { StrictMode, Suspense, lazy, useLayoutEffect } from "react";
import { createRoot, hydrateRoot, type Root as ReactRoot } from "react-dom/client";
import App from "./App.tsx";
import { usePath } from "./lib/router";
import { Home } from "./pages/Home";
import { ActuatorsPage } from "./pages/actuators/ActuatorsPage";
import { ActuatorPage } from "./pages/actuator/ActuatorPage";
import { CommandPalette } from "./components/CommandPalette";
import { Agents } from "./pages/Agents";
import { GalleryRoot } from "./GalleryRoot";
import { Compare } from "./pages/Compare";
import { ArmTorqueCalculator } from "./pages/ArmTorqueCalculator";
import { ARM_TORQUE_PATH } from "../../src/engineering/arm-torque";
import { HumanoidGuide } from "./pages/HumanoidGuide";
import { HUMANOID_GUIDE_PATH } from "../../src/server/agent/humanoid-joints";
import { MOTOR_TORQUE_PATH, MotorTorqueCalculator } from "./pages/MotorTorqueCalculator";
import { Startups } from "./pages/Startups";
import { STARTUPS_PATH } from "../../src/startups";
import { Investors } from "./pages/Investors";
import { INVESTORS_PATH } from "../../src/investors";
import { SupplyChainLab } from "./pages/supply-chain/SupplyChainLab";
import { LAB_PATH } from "../../src/supply-chain/lab-fixtures";
import { Humanoids } from "./pages/humanoids/Humanoids";
import { HUMANOIDS_PATH } from "../../src/humanoids";
import { Contributors } from "./pages/Contributors";
import { CONTRIBUTORS_PATH, PEOPLE_PATH } from "../../src/people";
import { Metals } from "./pages/supply-chain/metals/Metals";
import { MetalRegionPage } from "./pages/supply-chain/metals/Region";
import { MetalStartups } from "./pages/supply-chain/metals/Startups";
import { MetalInvestors } from "./pages/supply-chain/metals/Investors";
import { METAL_INVESTORS_ALIAS, METAL_INVESTORS_PATH } from "../../src/supply-chain/metals/investors";
import { METAL_STARTUPS_PATH } from "../../src/supply-chain/metals/startups";
import { METAL_MARKET_PATH } from "../../src/supply-chain/metals/demand";
import { METALS_PATH } from "../../src/supply-chain/metals";
import { getMetalRegion } from "../../src/supply-chain/metals/regions";
import { Policy } from "./pages/supply-chain/policy/Policy";
import { POLICY_PATH } from "../../src/supply-chain/policy";
import { Hub } from "./pages/supply-chain/hub/Hub";
import { SC_PATH } from "../../src/supply-chain/hub";
import { OpenSource } from "./pages/open-source/OpenSource";
import { Trends } from "./pages/trends/Trends";
import { TRENDS_PATH } from "../../src/trends";
import { Market } from "./pages/market/Market";
import { MARKET_PATH } from "../../src/market/path";
import { Prices } from "./pages/prices/Prices";
import { PRICES_PATH } from "../../src/prices";
import { PATENTS_PATH } from "../../src/patents/path";
import { OPEN_SOURCE_PATH } from "../../src/open-source";
import { Benchmarks } from "./pages/benchmarks/Benchmarks";
import { BENCHMARKS_PATH } from "../../src/benchmarks";
import { HEAT_PATH } from "../../src/benchmarks/heat";
import { HeatCurves } from "./pages/heat/HeatCurves";
import { MANUFACTURING_PATH } from "../../src/supply-chain/processes/path";
import { ALTS_PATH } from "../../src/supply-chain/alts/path";
import { BOM_PATH } from "../../src/supply-chain/bom/path";
import { IDIOT_PATH } from "../../src/supply-chain/idiot/path";
import { PublicHeader } from "./components/PublicHeader";

// The process map carries its 3D vignette specs, so it loads in its own chunk.
const Manufacturing = lazy(() =>
    import("./pages/supply-chain/manufacturing/Manufacturing").then((m) => ({ default: m.Manufacturing })),
);

// /alts carries its 3D scene specs too.
const Alts = lazy(() => import("./pages/supply-chain/alts/Alts").then((m) => ({ default: m.Alts })));

// /bom carries the four teardowns and their 3D scene specs.
const Bom = lazy(() => import("./pages/supply-chain/bom/Bom").then((m) => ({ default: m.Bom })));

// /idiot reads the teardowns too.
const Idiot = lazy(() => import("./pages/supply-chain/idiot/Idiot").then((m) => ({ default: m.Idiot })));

// /metals/market brings d3-sankey, so it loads in its own chunk.
const MetalMarket = lazy(() => import("./pages/supply-chain/metals/MetalMarket").then((m) => ({ default: m.MetalMarket })));

function MetalMarketLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page mt-page">
        <PublicHeader path={METALS_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading the magnet metal market</p>
        </main>
    </div>;
}

function BomLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page bm-page">
        <PublicHeader path={BOM_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading bill of materials</p>
        </main>
    </div>;
}

function IdiotLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page ix-page">
        <PublicHeader path={IDIOT_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading the idiot index</p>
        </main>
    </div>;
}

function AltsLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page al-page">
        <PublicHeader path={ALTS_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading alternatives</p>
        </main>
    </div>;
}

// While the chunk loads, keep the site header and the page frame on screen.
function ManufacturingLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page mf-page">
        <PublicHeader path={MANUFACTURING_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true" />
    </div>;
}
import { CountryPage } from "./pages/supply-chain/country/CountryPage";
import { LIVE_COUNTRY_PAGES } from "../../src/supply-chain/country-pages";
import { SDK_PATH } from "../../src/sdk";

// /sdk carries its evidence dataset (several hundred KB), so it loads in its
// own chunk too.
const Sdk = lazy(() => import("./pages/sdk/Sdk").then((m) => ({ default: m.Sdk })));

function SdkLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page sdk-page">
        <PublicHeader path={SDK_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading SDK scores</p>
        </main>
    </div>;
}

// /people carries the directory, its network layout and the map, so it
// loads in its own chunk.
const Patents = lazy(() => import("./pages/patents/Patents").then((m) => ({ default: m.Patents })));
const People = lazy(() => import("./pages/people/People").then((m) => ({ default: m.People })));

function PeopleLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page pp-page">
        <PublicHeader path={PEOPLE_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading people</p>
        </main>
    </div>;
}

function PatentsLoading({ menuOpen }: { menuOpen: boolean }) {
    return <div className="tool-page">
        <PublicHeader path={PATENTS_PATH} initialOpen={menuOpen} />
        <main className="tool-main" aria-busy="true">
            <p role="status">Loading patents</p>
        </main>
    </div>;
}

function Page({ menuOpen }: { menuOpen: boolean }) {
    const path = usePath();
    if (path === "/compare") return <Compare menuOpen={menuOpen} />;
    if (path === "/robots" || path === "/robot") return <Home menuOpen={menuOpen} />;
    if (path === "/actuators") return <ActuatorsPage menuOpen={menuOpen} />;
    if (path === "/agents") return <Agents menuOpen={menuOpen} />;
    if (path === ARM_TORQUE_PATH) return <ArmTorqueCalculator menuOpen={menuOpen} />;
    if (path === HUMANOID_GUIDE_PATH) return <HumanoidGuide menuOpen={menuOpen} />;
    if (path === STARTUPS_PATH) return <Startups menuOpen={menuOpen} />;
    if (path === INVESTORS_PATH) return <Investors menuOpen={menuOpen} />;
    if (path === MOTOR_TORQUE_PATH) return <MotorTorqueCalculator menuOpen={menuOpen} />;
    if (path === LAB_PATH) return <SupplyChainLab menuOpen={menuOpen} />;
    if (path === HUMANOIDS_PATH) return <Humanoids menuOpen={menuOpen} />;
    if (path === CONTRIBUTORS_PATH) return <Contributors menuOpen={menuOpen} />;
    if (path === PEOPLE_PATH) return <Suspense fallback={<PeopleLoading menuOpen={menuOpen} />}><People menuOpen={menuOpen} /></Suspense>;
    if (path === SC_PATH) return <Hub menuOpen={menuOpen} />;
    if (path === METALS_PATH) return <Metals menuOpen={menuOpen} />;
    if (path === METAL_STARTUPS_PATH) return <MetalStartups menuOpen={menuOpen} />;
    if (path === METAL_INVESTORS_PATH || path === METAL_INVESTORS_ALIAS) return <MetalInvestors menuOpen={menuOpen} />;
    if (path === METAL_MARKET_PATH) return <Suspense fallback={<MetalMarketLoading menuOpen={menuOpen} />}><MetalMarket menuOpen={menuOpen} /></Suspense>;
    const metalRegion = path.startsWith(`${METALS_PATH}/`) ? getMetalRegion(path.slice(METALS_PATH.length + 1)) : undefined;
    if (metalRegion) return <MetalRegionPage region={metalRegion} menuOpen={menuOpen} />;
    if (path === POLICY_PATH) return <Policy menuOpen={menuOpen} />;
    if (path === OPEN_SOURCE_PATH) return <OpenSource menuOpen={menuOpen} />;
    if (path === TRENDS_PATH) return <Trends menuOpen={menuOpen} />;
    if (path === MARKET_PATH) return <Market menuOpen={menuOpen} />;
    if (path === PRICES_PATH) return <Prices menuOpen={menuOpen} />;
    if (path === PATENTS_PATH) return <Suspense fallback={<PatentsLoading menuOpen={menuOpen} />}><Patents menuOpen={menuOpen} /></Suspense>;
    if (path === BENCHMARKS_PATH) return <Benchmarks menuOpen={menuOpen} />;
    if (path === HEAT_PATH) return <HeatCurves menuOpen={menuOpen} />;
    if (path === MANUFACTURING_PATH) return <Suspense fallback={<ManufacturingLoading menuOpen={menuOpen} />}><Manufacturing menuOpen={menuOpen} /></Suspense>;
    if (path === BOM_PATH || path.startsWith(`${BOM_PATH}/`)) return <Suspense fallback={<BomLoading menuOpen={menuOpen} />}><Bom menuOpen={menuOpen} /></Suspense>;
    if (path === IDIOT_PATH) return <Suspense fallback={<IdiotLoading menuOpen={menuOpen} />}><Idiot menuOpen={menuOpen} /></Suspense>;
    if (path === ALTS_PATH) return <Suspense fallback={<AltsLoading menuOpen={menuOpen} />}><Alts menuOpen={menuOpen} /></Suspense>;
    const country = LIVE_COUNTRY_PAGES.find((p) => p.path === path);
    if (country) return <CountryPage page={country} menuOpen={menuOpen} />;
    if (path === SDK_PATH) return <Suspense fallback={<SdkLoading menuOpen={menuOpen} />}><Sdk menuOpen={menuOpen} /></Suspense>;
    if (path.startsWith("/actuators/")) {
        const raw = path.slice("/actuators/".length);
        let id = raw;
        try {
            id = decodeURIComponent(raw);
        } catch {
            // Malformed percent-encoding: fall back to the raw value, which
            // routes to the missing-actuator state rather than crashing render.
        }
        return <ActuatorPage id={id} menuOpen={menuOpen} />;
    }
    return <App menuOpen={menuOpen} />;
}

function Root({ menuOpen, restoreFragment }: { menuOpen: boolean; restoreFragment: () => void }) {
    useLayoutEffect(restoreFragment, [restoreFragment]);
    // The command palette lives outside the page switch so Cmd+K works on every
    // route and its jumps survive page changes.
    return (
        <>
            <Page menuOpen={menuOpen} />
            <CommandPalette />
        </>
    );
}

// Only restore the comparison category being navigated to. Other fragments,
// selections, gallery hydration and controls already focused by the user are
// untouched. This callback runs once at the SSR replacement commit, not on
// subsequent selection/history renders (including StrictMode's effect replay).
function comparisonFragmentRestorer(container: HTMLElement): () => void {
    const hash = window.location.hash;
    const id = hash.slice(1);
    const target = document.getElementById(id);
    const active = document.activeElement;
    const restore = window.location.pathname === "/compare" &&
        /^compare-[a-z_]+$/.test(id) && target !== null && container.contains(target) &&
        (active === target || active === document.body);
    const top = target ? target.getBoundingClientRect().top : 0;
    let pending = restore;
    return () => {
        if (!pending) return;
        pending = false;
        if (window.location.hash !== hash || (document.activeElement !== document.body && document.activeElement !== target)) return;
        const replacement = document.getElementById(id);
        if (!replacement || !container.contains(replacement)) return;
        replacement.focus({ preventScroll: true });
        window.scrollBy(0, replacement.getBoundingClientRect().top - top);
    };
}

// Only the built gallery is hydrated. All other routes keep their prior mount.
export function mountApp(container: HTMLElement): ReactRoot {
    if (
        window.location.pathname === "/actuators" &&
        container.dataset.galleryPrerender === "true"
    ) {
        return hydrateRoot(
            container,
            <StrictMode>
                <GalleryRoot menuOpen={container.querySelector<HTMLDetailsElement>(".site-menu")?.open ?? false} />
            </StrictMode>,
        );
    }
    const menuOpen = container.querySelector<HTMLDetailsElement>(".site-menu")?.open ?? false;
    const restoreFragment = comparisonFragmentRestorer(container);
    const root = createRoot(container);
    root.render(
        <StrictMode>
            <Root menuOpen={menuOpen} restoreFragment={restoreFragment} />
        </StrictMode>,
    );
    return root;
}
