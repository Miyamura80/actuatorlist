import { type PageKey, pageKeyOf } from "../../../page-routes";
import { DIST_DIR } from "../../static";

// Tags that start a page's own code before the entry script, which would
// otherwise only ask for it once it had loaded and run. The file lists come
// from the build (frontend/page-chunks.ts); without a build there are none.

type PageFiles = Partial<Record<PageKey, { js: string[]; css: string[] }>>;

let cache: PageFiles | null = null;

async function pageFiles(): Promise<PageFiles> {
    if (cache) return cache;
    const file = Bun.file(`${DIST_DIR}/page-chunks.json`);
    cache = (await file.exists()) ? ((await file.json()) as PageFiles) : {};
    return cache;
}

// `head` holds the page's own styles, which block painting like the shared
// ones. `bodyEnd` starts its scripts. A browser runs an inline script only once
// the stylesheets above it have arrived, so on a slow connection the scripts
// never take bandwidth from the first paint (preload tags in the head delayed
// it by about 0.5 s on a phone).
export async function pageChunkTags(
    path: string,
    built = pageFiles(),
): Promise<{ head: string; bodyEnd: string }> {
    const page = pageKeyOf(path);
    const files = page ? (await built)[page] : undefined;
    if (!files) return { head: "", bodyEnd: "" };
    return {
        head: files.css
            .map((f) => `<link rel="stylesheet" crossorigin href="${f}">`)
            .join(""),
        bodyEnd: `<script>for(const f of ${JSON.stringify(files.js)}){const l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=f;document.head.append(l)}</script>`,
    };
}
