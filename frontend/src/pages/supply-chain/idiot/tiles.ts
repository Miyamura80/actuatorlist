import { BANDS, type Band, wholeTiles } from "../../../../../src/supply-chain/idiot";

// Geometry of /idiot's tile pictures: one tile is one dollar (or one gram).
// A cost mountain stands upside down on its metal: the bottom row is the
// metal, and every row above is one tile wider.

export interface Tile {
    // Stays the same between scenes, so a tile can travel.
    key: string;
    // Which mountain it belongs to.
    group: string;
    x: number;
    y: number;
    size: number;
    band: Band;
    // Row from the ground, which sets when it lands.
    row: number;
}

export interface Mountain {
    id: string;
    // Tiles from the bottom up.
    bands: Band[];
    // Metal worth less than one tile: drawn as a sliver under the mountain.
    sliver?: number;
}

// Where one mountain landed, for its label.
export interface Cell {
    id: string;
    left: number;
    width: number;
    // Centre and top of the tiles, and the ground they stand on.
    centre: number;
    top: number;
    ground: number;
}

export interface Scene {
    tiles: Tile[];
    cells: Cell[];
    height: number;
    pitch: number;
}



export function bandTiles(amounts: Record<Band, number>, total: number): Band[] {
    const counts = wholeTiles(BANDS.map((b) => amounts[b]), total);
    return BANDS.flatMap((b, i) => new Array<Band>(counts[i] ?? 0).fill(b));
}

interface Shape {
    // Tiles in the bottom row.
    base: number;
    // Tiles per row, bottom first.
    rows: readonly number[];
}

// layout() asks for the same shapes at every scale it tries.
const shapes = new WeakMap<Mountain, Shape>();

function shapeOf(m: Mountain): Shape {
    const known = shapes.get(m);
    if (known) return known;
    const base = m.sliver !== undefined ? 1 : Math.max(1, m.bands.filter((b) => b === "metal").length);
    const rows: number[] = [];
    let left = m.bands.length;
    for (let width = base; left > 0; width += 1) {
        rows.push(Math.min(width, left));
        left -= width;
    }
    const shape = { base, rows };
    shapes.set(m, shape);
    return shape;
}

const baseOf = (m: Mountain) => shapeOf(m).base;
export const rowsOf = (m: Mountain) => shapeOf(m).rows;

export interface LayoutOptions {
    width: number;
    height: number;
    // Room each mountain needs for its label, sideways and below.
    minCell: number;
    labelHeight: number;
    // Room above each mountain, for its picture.
    headroom?: number;
    gap?: number;
    maxPitch?: number;
    // Never wrap onto more lines than this.
    maxLines?: number;
}

const colsOf = (m: Mountain) => Math.max(1, baseOf(m) + rowsOf(m).length - 1);

// Mountains in reading order, wrapped into lines that fit the width.
function wrap(ms: readonly Mountain[], pitch: number, o: Required<LayoutOptions>): Mountain[][] {
    const lines: Mountain[][] = [];
    let used = 0;
    for (const m of ms) {
        const w = Math.max(colsOf(m) * pitch, o.minCell);
        const line = lines.at(-1);
        if (line && used + o.gap + w <= o.width) {
            line.push(m);
            used += o.gap + w;
        } else {
            lines.push([m]);
            used = w;
        }
    }
    return lines;
}

const lineHeight = (line: readonly Mountain[], pitch: number, o: Required<LayoutOptions>) =>
    Math.max(...line.map((m) => rowsOf(m).length)) * pitch + o.labelHeight + o.headroom;

const fits = (ms: readonly Mountain[], pitch: number, o: Required<LayoutOptions>) =>
    wrap(ms, pitch, o).length <= o.maxLines &&
    ms.every((m) => colsOf(m) * pitch <= o.width) &&
    wrap(ms, pitch, o).reduce((h, line) => h + lineHeight(line, pitch, o), 0) <= o.height;

function mountainTiles(m: Mountain, centre: number, ground: number, pitch: number): Tile[] {
    const size = Math.max(1, pitch - Math.max(1, Math.round(pitch * 0.16)));
    const tiles: Tile[] = [];
    let i = 0;
    rowsOf(m).forEach((count, row) => {
        const full = baseOf(m) + row;
        for (let col = 0; col < count; col += 1) {
            tiles.push({
                key: `${m.id}:${i}`,
                group: m.id,
                x: centre + (col - full / 2) * pitch,
                y: ground - (row + 1) * pitch,
                size,
                band: m.bands[i] ?? "unknown",
                row,
            });
            i += 1;
        }
    });
    return tiles;
}

// Below this the tiles run together.
const MIN_PITCH = 1.4;

// One scale for every mountain: the largest at which they all fit.
export function layout(mountains: readonly Mountain[], options: LayoutOptions): Scene {
    const o = { gap: 24, maxPitch: 14, headroom: 0, maxLines: 9, ...options };
    let pitch = MIN_PITCH;
    for (let p = MIN_PITCH; p <= o.maxPitch; p += 0.1) if (fits(mountains, p, o)) pitch = p;
    const tiles: Tile[] = [];
    const cells: Cell[] = [];
    let y = 0;
    for (const line of wrap(mountains, pitch, o)) {
        const widths = line.map((m) => Math.max(colsOf(m) * pitch, o.minCell));
        const spare = o.width - widths.reduce((a, b) => a + b, 0);
        const space = line.length > 1 ? Math.min(spare / (line.length - 1), 96) : 0;
        const ground = y + lineHeight(line, pitch, o) - o.labelHeight;
        let x = (spare - space * (line.length - 1)) / 2;
        line.forEach((m, i) => {
            const width = widths[i] ?? 0;
            const centre = x + width / 2;
            tiles.push(...mountainTiles(m, centre, ground, pitch));
            cells.push({ id: m.id, left: x, width, centre, top: ground - rowsOf(m).length * pitch, ground });
            x += width + space;
        });
        y += lineHeight(line, pitch, o);
    }
    return { tiles, cells, height: y, pitch };
}

// ---- One steel cup: a block of 1 g tiles, then the cup and the chips -----

const CUP_SIDE = 10;

export function cupScenes(billet: number, part: number, width: number, height: number) {
    const cols = Math.ceil(Math.sqrt(billet));
    const rows = Math.ceil(billet / cols);
    // The chips heap up as an ordinary pile, beside the block.
    const chips = billet - part;
    const heapBase = Math.ceil(Math.sqrt(2 * chips));
    let heapRows = 0;
    for (let left = chips; left > 0; heapRows += 1) left -= Math.max(1, heapBase - heapRows);
    const pitch = Math.min(width / (cols + 2 + heapBase), height / Math.max(rows, heapRows));
    const size = pitch - Math.max(1, Math.round(pitch * 0.14));
    const ground = height;
    const wall = (part - CUP_SIDE) / 2;
    const left = Math.floor((cols - CUP_SIDE) / 2);
    const bottom = Math.floor((rows - wall) / 2);
    const inCup = (c: number, r: number) =>
        (r === bottom && c >= left && c < left + CUP_SIDE) ||
        (r > bottom && r <= bottom + wall && (c === left || c === left + CUP_SIDE - 1));
    const heap: { x: number; y: number; row: number }[] = [];
    for (let row = 0, n = heapBase; heap.length < chips; row += 1, n -= 1)
        for (let c = 0; c < Math.max(1, n) && heap.length < chips; c += 1)
            heap.push({ x: (cols + 2 + row / 2 + c) * pitch, y: ground - (row + 1) * pitch, row });
    const block: Tile[] = [];
    const carved: Tile[] = [];
    let chip = 0;
    for (let i = 0; i < billet; i += 1) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const at = { key: `g:${i}`, group: "cup", x: c * pitch, y: ground - (r + 1) * pitch, size, band: "metal" as Band, row: r };
        block.push(at);
        const h = inCup(c, r) ? undefined : heap[chip];
        if (h) chip += 1;
        carved.push(h ? { ...at, x: h.x, y: h.y, row: h.row, band: "lost" } : at);
    }
    return { block, carved };
}
