import { renderToString } from "react-dom/server";
import { GalleryRoot } from "../src/GalleryRoot";
import { ACTUATORS } from "../src/lib/data";
import { ActuatorPage } from "../src/pages/actuator/ActuatorPage";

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
// in its final place when React mounts (src/server/agent/html/render.ts).
await Promise.all(ACTUATORS.map((a) => prerender(`actuator-pages/${a.id}`, <ActuatorPage id={a.id} />)));
console.log(`Prerendered ${ACTUATORS.length} actuator pages`);
