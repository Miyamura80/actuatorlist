// Writes dist/page-css.json: every built stylesheet cut into rules, each with
// the classes and ids it needs. The server puts the rules a page uses into the
// page itself (src/server/agent/html/page-css.ts), so the first paint does not
// wait for the whole stylesheet.
import { readdir } from "node:fs/promises";
import postcss, { type AtRule, type ChildNode, type Rule } from "postcss";
import type { CssPart } from "../../src/server/agent/html/page-css";

const DIST = `${import.meta.dir}/../dist`;

// What an element (or its parents) must carry for the selector to match.
// Anything in brackets, such as :not(.open) or [href], is left out: a rule may
// then be kept without need, never dropped by mistake.
function needs(selector: string): string[] {
    let bare = selector.replace(/\\./g, (escaped) => `\\${escaped.charCodeAt(1).toString(16)} `);
    for (let last = ""; last !== bare; ) {
        last = bare;
        bare = bare.replace(/\([^()]*\)|\[[^[\]]*\]/g, "");
    }
    return [...bare.matchAll(/[.#]((?:\\[0-9a-f]+ |[\w-]|[\u0080-\uffff])+)/g)].map((m) =>
        (m[1] as string).replace(/\\([0-9a-f]+) /g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16))),
    );
}

function cut(nodes: readonly ChildNode[]): CssPart[] {
    return nodes.flatMap((node): CssPart[] => {
        if (node.type === "rule") return [{ css: node.toString(), needs: (node as Rule).selectors.map(needs) }];
        if (node.type !== "atrule") return [];
        const at = node as AtRule;
        if (/keyframes$/.test(at.name)) return [{ css: at.toString(), keyframes: at.params }];
        // Statements (@layer a, b;) and @property blocks hold no rules.
        if (!at.nodes || at.name === "property" || at.name === "font-face") return [{ css: at.nodes ? at.toString() : `${at.toString()};` }];
        return [{ open: `@${at.name} ${at.params}{`, parts: cut(at.nodes) }];
    });
}

const files = (await readdir(`${DIST}/assets`)).filter((name) => name.endsWith(".css"));
const sheets = await Promise.all(
    files.map(async (name) => [`/assets/${name}`, cut(postcss.parse(await Bun.file(`${DIST}/assets/${name}`).text()).nodes)] as const),
);
await Bun.write(`${DIST}/page-css.json`, JSON.stringify(Object.fromEntries(sheets)));
console.log(`Cut ${files.length} stylesheets into rules`);
