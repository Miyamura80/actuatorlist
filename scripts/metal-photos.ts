// Photos of the magnet metals on /metals. One command:
//
//   bun scripts/metal-photos.ts <metalId> <file> <left> <top> <size>
//
// <file> is a local copy, at any size, of the square original named by the
// photo's record in src/supply-chain/metals/photos.json. The square crop
// (fractions of the width) is scaled to 360px WebP at
// frontend/public/metal-photos/<id>.webp and stored in the record, so the
// image can be rebuilt. Colours are left alone. Add the
// record first: source page, author and licence, all read on the source page.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import type { MetalPhoto } from "../src/supply-chain/metals/photos";

const RECORDS = "src/supply-chain/metals/photos.json";
const EDGE = 360;

const [id = "", file = "", ...box] = process.argv.slice(2);
const [left = Number.NaN, top = Number.NaN, size = Number.NaN] = box.map(Number);
const records: Record<string, MetalPhoto> = JSON.parse(readFileSync(RECORDS, "utf8"));
const record = records[id];
if (!record || !file || [left, top, size].some(Number.isNaN)) {
    console.error("Usage: metal-photos.ts <metalId> <file> <left> <top> <size>");
    process.exit(1);
}
const { width } = await sharp(file).metadata();
const px = (fraction: number) => Math.round(fraction * width);
await sharp(file)
    .extract({ left: px(left), top: px(top), width: px(size), height: px(size) })
    .resize(EDGE, EDGE)
    .webp({ quality: 80 })
    .toFile(`frontend/public${record.path}`);
record.crop = { left, top, size };
writeFileSync(RECORDS, `${JSON.stringify(records, null, 4)}\n`);
console.log(`Wrote frontend/public${record.path}`);
