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

// `head` holds the page's own styles, `bodyEnd` its scripts. At the end of the
// body their downloads start behind the page's own HTML, which carries the CSS
// for its first paint (page-css.ts).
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
        bodyEnd: files.js
            .map((f) => `<link rel="modulepreload" crossorigin href="${f}">`)
            .join(""),
    };
}
