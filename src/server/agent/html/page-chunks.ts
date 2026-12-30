import { type PageKey, pageKeyOf } from "../../../page-routes";
import { DIST_DIR } from "../../static";

// Tags that start a page's own code with the document. The entry script would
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

export async function pageChunkTags(
    path: string,
    built = pageFiles(),
): Promise<string> {
    const page = pageKeyOf(path);
    const files = page ? (await built)[page] : undefined;
    if (!files) return "";
    return [
        ...files.css.map((f) => `<link rel="stylesheet" crossorigin href="${f}">`),
        ...files.js.map((f) => `<link rel="modulepreload" crossorigin href="${f}">`),
    ].join("");
}
