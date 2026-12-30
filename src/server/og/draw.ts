import { existsSync, readFileSync } from "node:fs";
import satori from "satori";
import sharp, { type OverlayOptions } from "sharp";
import { DIST_DIR } from "../static";

// Draws a 1200x630 link-preview card: the page grid, then any pictures, then
// text and boxes laid out by satori. Fonts come from npm and text becomes
// paths, so the image is the same on every machine.

export const WIDTH = 1200;
export const HEIGHT = 630;

export const INK = {
    text: "#ffffff",
    muted: "#9aa3a5",
    cyan: "#c3fffd",
    cyanDim: "#7ee0dc",
    line: "#2f3536",
    panel: "#0d0f0f",
};

export type Style = Record<string, string | number>;
type Child = El | string | number | false | null | undefined;
export interface El {
    type: string;
    props: { style?: Style; children?: Child[]; [attr: string]: unknown };
}

// A flex box; satori needs the display spelled out.
export function box(style: Style, ...children: Child[]): El {
    return {
        type: "div",
        props: {
            style: { display: "flex", boxSizing: "border-box", ...style },
            children,
        },
    };
}

export function mono(size: number, color = INK.muted, weight = 500): Style {
    return { fontFamily: "JetBrains Mono", fontSize: size, fontWeight: weight, color };
}

export interface Picture {
    // A site path such as /posters/robot-arm.webp.
    src: string;
    left: number;
    top: number;
    width: number;
    height: number;
    // Photos sit whole on a tile of their own background; renders fill their
    // frame and fade into the page.
    kind: "photo" | "render";
}

export interface Drawing {
    pictures: Picture[];
    // Raw SVG under the text, e.g. a map.
    svg?: string;
    body: El;
}

const font = (name: string, weight: 500 | 600 | 800, url: string) => ({
    name,
    weight,
    style: "normal" as const,
    data: readFileSync(new URL(url)),
});
let fonts: ReturnType<typeof font>[] | null = null;
// Literal paths, so the unused-package check can see them.
function loadFonts() {
    fonts ??= [
        font(
            "Inter",
            500,
            import.meta.resolve("@fontsource/inter/files/inter-latin-500-normal.woff"),
        ),
        font(
            "Inter",
            600,
            import.meta.resolve("@fontsource/inter/files/inter-latin-600-normal.woff"),
        ),
        font(
            "Inter",
            800,
            import.meta.resolve("@fontsource/inter/files/inter-latin-800-normal.woff"),
        ),
        font(
            "JetBrains Mono",
            500,
            import.meta.resolve(
                "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff",
            ),
        ),
    ];
    return fonts;
}

// The built site, or its source folder when nothing is built (tests).
export function publicFile(path: string): string {
    const root = [DIST_DIR, "frontend/public"].find((dir) => existsSync(dir + path));
    if (!root) throw new Error(`No such public file: ${path}`);
    return root + path;
}

const svgTag = (body: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${body}</svg>`;

const BACKDROP = svgTag(
    `<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#141616"/></pattern></defs><rect width="100%" height="100%"/><rect width="100%" height="100%" fill="url(#g)"/><rect y="${HEIGHT - 6}" width="100%" height="6" fill="${INK.cyanDim}"/>`,
);

const fade = (w: number, h: number) =>
    Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".22" stop-color="#fff"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".12" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="url(#y)"/></mask></defs><rect width="100%" height="100%" fill="url(#x)" mask="url(#m)"/></svg>`,
    );

async function layer(p: Picture): Promise<OverlayOptions> {
    const file = publicFile(p.src);
    const at = { left: p.left, top: p.top };
    if (p.kind === "render") {
        const input = await sharp(file)
            .resize(p.width, p.height, { fit: "cover" })
            .ensureAlpha()
            .composite([{ input: fade(p.width, p.height), blend: "dest-in" }])
            .png()
            .toBuffer();
        return { input, ...at };
    }
    const { background, plain } = await backdropOf(file);
    const flat = await sharp(file).flatten({ background }).png().toBuffer();
    // A cut-out on a plain background loses its margins and gets even ones back.
    const pad = plain ? 24 : 0;
    const photo = plain
        ? await sharp(flat).trim({ background, threshold: 16 }).png().toBuffer()
        : flat;
    const input = await sharp(photo)
        .resize(p.width - 2 * pad, p.height - 2 * pad, { fit: "contain", background })
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background })
        .png()
        .toBuffer();
    return { input, ...at };
}

// The colour most of the photo's corners share, and whether it is a plain
// light background (three corners agreeing, so a logo in one does not count).
async function backdropOf(file: string) {
    const { data, info } = await sharp(file)
        .flatten({ background: "#fff" })
        .toColourspace("srgb")
        .raw()
        .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => {
        const i = (y * info.width + x) * info.channels;
        return [data[i] ?? 255, data[i + 1] ?? 255, data[i + 2] ?? 255] as const;
    };
    const right = info.width - 2;
    const bottom = info.height - 2;
    const corners = [
        pixel(1, 1),
        pixel(right, 1),
        pixel(1, bottom),
        pixel(right, bottom),
    ];
    const alike = (a: readonly number[], b: readonly number[]) =>
        a.every((v, i) => Math.abs(v - (b[i] ?? 0)) <= 6);
    const votes = corners.map((c) => corners.filter((o) => alike(c, o)).length);
    const top = Math.max(...votes);
    const [r, g, b] = corners[votes.indexOf(top)] ?? [255, 255, 255];
    return { background: { r, g, b }, plain: top >= 3 && Math.min(r, g, b) > 225 };
}

export async function draw(d: Drawing): Promise<Uint8Array<ArrayBuffer>> {
    const text = await satori(d.body as unknown as Parameters<typeof satori>[0], {
        width: WIDTH,
        height: HEIGHT,
        fonts: loadFonts(),
    });
    const layers = await Promise.all(d.pictures.map(layer));
    if (d.svg) layers.push({ input: Buffer.from(svgTag(d.svg)) });
    layers.push({ input: Buffer.from(text) });
    const image = await sharp(Buffer.from(BACKDROP))
        .composite(layers)
        .flatten({ background: "#000" })
        .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
        .toBuffer();
    return new Uint8Array(image);
}

const pictureHashes = new Map<string, string>();
function pictureHash(src: string): string {
    let hash = pictureHashes.get(src);
    if (!hash) {
        hash = Bun.hash(readFileSync(publicFile(src))).toString(36);
        pictureHashes.set(src, hash);
    }
    return hash;
}

// Changes with anything on the card, including a picture replaced in place.
export function drawingVersion(d: Drawing, hashOf = pictureHash): string {
    const pictures = d.pictures.map((p) => hashOf(p.src));
    return new Bun.CryptoHasher("sha256")
        .update(JSON.stringify([d, pictures, BACKDROP]))
        .digest("hex")
        .slice(0, 8);
}
