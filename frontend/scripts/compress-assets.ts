// Writes a brotli copy (.br) next to every script and stylesheet in
// dist/assets, for src/server/static.ts to send. The CDN only gzips these
// files, which is about a sixth larger.
import { readdir } from "node:fs/promises";
import { promisify } from "node:util";
import { brotliCompress, constants } from "node:zlib";

const compress = promisify(brotliCompress);
const DIR = `${import.meta.dir}/../dist/assets`;

const names = (await readdir(DIR)).filter((name) => /\.(js|css)$/.test(name));
await Promise.all(
    names.map(async (name) => {
        const body = await Bun.file(`${DIR}/${name}`).bytes();
        const params = {
            [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
            [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
            [constants.BROTLI_PARAM_SIZE_HINT]: body.length,
        };
        await Bun.write(`${DIR}/${name}.br`, await compress(body, { params }));
    }),
);
console.log(`Compressed ${names.length} scripts and stylesheets`);
