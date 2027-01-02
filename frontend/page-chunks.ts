import type { Plugin, Rollup } from "vite";
import type { PageKey } from "../src/page-routes";

// Writes dist/page-chunks.json: the files each page needs beyond the ones
// index.html already names. The server preloads them with the page
// (src/server/agent/html/page-chunks.ts), so its code is not discovered late,
// and a hovered link prefetches them (src/lib/prefetch.ts).

// The module src/pages.tsx imports for each page.
export const PAGE_MODULES: Record<PageKey, string> = {
    home: "App.tsx",
    robots: "pages/Home.tsx",
    actuators: "GalleryRoot.tsx",
    actuator: "pages/actuator/ActuatorPage.tsx",
    compare: "pages/Compare.tsx",
    agents: "pages/Agents.tsx",
    armTorque: "pages/ArmTorqueCalculator.tsx",
    motorTorque: "pages/MotorTorqueCalculator.tsx",
    humanoidGuide: "pages/HumanoidGuide.tsx",
    startups: "pages/Startups.tsx",
    investors: "pages/Investors.tsx",
    humanoids: "pages/humanoids/Humanoids.tsx",
    contributors: "pages/Contributors.tsx",
    people: "pages/people/People.tsx",
    openSource: "pages/open-source/OpenSource.tsx",
    sdk: "pages/sdk/Sdk.tsx",
    trends: "pages/trends/Trends.tsx",
    market: "pages/market/Market.tsx",
    prices: "pages/prices/Prices.tsx",
    patents: "pages/patents/Patents.tsx",
    benchmarks: "pages/benchmarks/Benchmarks.tsx",
    heat: "pages/heat/HeatCurves.tsx",
    hub: "pages/supply-chain/hub/Hub.tsx",
    cnc: "pages/supply-chain/cnc/Cnc.tsx",
    lab: "pages/supply-chain/SupplyChainLab.tsx",
    policy: "pages/supply-chain/policy/Policy.tsx",
    metals: "pages/supply-chain/metals/Metals.tsx",
    metalMarket: "pages/supply-chain/metals/MetalMarket.tsx",
    metalStartups: "pages/supply-chain/metals/Startups.tsx",
    metalInvestors: "pages/supply-chain/metals/Investors.tsx",
    metalRegion: "pages/supply-chain/metals/RegionRoute.tsx",
    manufacturing: "pages/supply-chain/manufacturing/Manufacturing.tsx",
    bom: "pages/supply-chain/bom/Bom.tsx",
    idiot: "pages/supply-chain/idiot/Idiot.tsx",
    alts: "pages/supply-chain/alts/Alts.tsx",
    country: "pages/supply-chain/country/CountryRoute.tsx",
};

export function pageChunks(): Plugin {
    return {
        name: "page-chunks",
        apply: "build",
        // After Vite has recorded each chunk's CSS files.
        enforce: "post",
        generateBundle(_options, bundle) {
            const chunks = Object.values(bundle).filter((f): f is Rollup.OutputChunk => f.type === "chunk");
            const byFile = new Map(chunks.map((c) => [c.fileName, c]));
            // A chunk and everything it imports statically, imports first, so
            // the CSS keeps the order the modules run in.
            const closure = (chunk: Rollup.OutputChunk, seen = new Set<Rollup.OutputChunk>(), out: Rollup.OutputChunk[] = []) => {
                if (seen.has(chunk)) return out;
                seen.add(chunk);
                for (const file of chunk.imports) {
                    const next = byFile.get(file);
                    if (next) closure(next, seen, out);
                }
                out.push(chunk);
                return out;
            };
            const entry = chunks.find((c) => c.isEntry);
            if (!entry) this.error("no entry chunk");
            const shared = new Set(closure(entry));
            const pages: Record<string, { js: string[]; css: string[] }> = {};
            for (const [page, module] of Object.entries(PAGE_MODULES)) {
                const chunk = chunks.find((c) => c.moduleIds.some((id) => id.endsWith(`/frontend/src/${module}`)));
                if (!chunk) this.error(`${page}: no chunk for src/${module}; it must be loaded with import() in src/pages.tsx`);
                const own = closure(chunk).filter((c) => !shared.has(c));
                pages[page] = {
                    js: own.map((c) => `/${c.fileName}`),
                    css: [...new Set(own.flatMap((c) => [...(c.viteMetadata?.importedCss ?? [])]))].map((f) => `/${f}`),
                };
            }
            this.emitFile({ type: "asset", fileName: "page-chunks.json", source: JSON.stringify(pages) });
        },
    };
}
