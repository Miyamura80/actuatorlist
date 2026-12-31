import { renderToString } from "react-dom/server";
import { PAGE_PATHS } from "../../src/page-routes";
import { BOM_SLUGS, bomCasePath } from "../../src/supply-chain/bom/path";
import { METAL_REGIONS, metalRegionPath } from "../../src/supply-chain/metals/regions";
import { GalleryRoot } from "../src/GalleryRoot";
import { ACTUATORS } from "../src/lib/data";
import { loadPage } from "../src/pages";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";

// Writes every page as React first draws it, so the server can send the page
// itself instead of a text stand-in (src/server/agent/html/render.ts).

const DIST = `${import.meta.dir}/../dist`;

// React's eager-image resource hint belongs in the document head, where the
// backend already supplies it. Keep the fragment exclusively the hydrated tree.
async function prerender(name: string, tree: React.ReactNode): Promise<void> {
    const html = await new HTMLRewriter()
        .on('link[rel="preload"][as="image"]', { element: (el) => el.remove() })
        .transform(new Response(renderToString(tree)))
        .text();
    await Bun.write(`${DIST}/${name}.html`, html);
}

await prerender("actuators", <GalleryRoot />);
console.log("Prerendered /actuators gallery");

// Each part's page as React first draws it, so the record below it is already
// in its final place when React mounts.
await Promise.all(ACTUATORS.map((a) => prerender(`actuator-pages/${a.id}`, <ActuatorPage id={a.id} />)));
console.log(`Prerendered ${ACTUATORS.length} actuator pages`);

// Pages read their first state (a chart, a filter) from the address. Here that
// is the plain path, with no query or hash. /compare is left to the server,
// which draws the actuators named in the query.
const paths = [...PAGE_PATHS, ...BOM_SLUGS.map(bomCasePath), ...METAL_REGIONS.map((r) => metalRegionPath(r.slug))].filter(
    (path) => path !== "/actuators" && path !== "/compare" && !path.endsWith(".html"),
);
const browserless = globalThis as { window?: unknown };
for (const path of paths) {
    const Page = await loadPage(path);
    browserless.window = { location: new URL(path, "https://actuatorlist.com") };
    // renderToString is synchronous, so no other page sees this address.
    const drawn = prerender(`pages${path === "/" ? "/index" : path}`, <Page menuOpen={false} />);
    delete browserless.window;
    await drawn;
}
console.log(`Prerendered ${paths.length} other pages`);
