// Reads the joint tree and visual meshes out of a MuJoCo robot file. MJCF is
// plain XML, and these files use no text nodes, so tags are all there is.

interface Tag {
    name: string;
    attrs: Record<string, string>;
    children: Tag[];
}

export interface Geom {
    file: string;
    pos: number[];
    quat: number[];
}

export interface Link {
    name: string;
    parent: number;
    pos: number[];
    quat: number[];
    joint?: { name: string; axis: number[]; slide: boolean };
    geoms: Geom[];
}

function parse(xml: string): Tag {
    const root: Tag = { name: "", attrs: {}, children: [] };
    const open = [root];
    for (const [, close, name, body, empty] of xml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([\w-]+)([^>]*?)(\/?)>/g)) {
        if (close) {
            open.pop();
            continue;
        }
        const tag: Tag = { name, attrs: {}, children: [] };
        for (const [, key, value] of body.matchAll(/([\w-]+)="([^"]*)"/g)) tag.attrs[key] = value;
        open[open.length - 1].children.push(tag);
        if (!empty) open.push(tag);
    }
    return root;
}

const all = (tag: Tag, name: string): Tag[] => tag.children.flatMap((c) => [...(c.name === name ? [c] : []), ...all(c, name)]);
const own = (tag: Tag, name: string) => tag.children.filter((c) => c.name === name);
const numbers = (s: string | undefined, or: number[]) => (s ? s.trim().split(/\s+/).map(Number) : or);

function place({ attrs }: Tag): { pos: number[]; quat: number[] } {
    const quat = numbers(attrs.quat, [1, 0, 0, 0]);
    const length = Math.sqrt(quat.reduce((sum, v) => sum + v * v, 0));
    return { pos: numbers(attrs.pos, [0, 0, 0]), quat: quat.map((v) => v / length) };
}

// `axisOf` gives a joint its axis where the file leaves it to a joint class.
export function readLinks(xml: string, axisOf: (jointClass: string | undefined) => number[]): Link[] {
    const root = parse(xml);
    const files = new Map<string, string>();
    for (const { attrs } of all(root, "mesh")) if (attrs.file) files.set(attrs.name ?? attrs.file.replace(/\.[^.]+$/, ""), attrs.file);
    const links: Link[] = [];
    const walk = (body: Tag, parent: number) => {
        const id = links.length;
        const [joint] = own(body, "joint");
        links.push({
            name: body.attrs.name,
            parent,
            ...place(body),
            joint: joint && {
                name: joint.attrs.name,
                axis: numbers(joint.attrs.axis, axisOf(joint.attrs.class)),
                slide: joint.attrs.class === "finger",
            },
            geoms: own(body, "geom")
                .filter((g) => g.attrs.mesh && !g.attrs.class?.includes("collision"))
                .map((g) => ({ file: files.get(g.attrs.mesh) as string, ...place(g) })),
        });
        for (const child of own(body, "body")) walk(child, id);
    };
    walk(own(all(root, "worldbody")[0], "body")[0], -1);
    return links;
}
