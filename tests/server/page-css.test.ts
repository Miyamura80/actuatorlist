import { expect, test } from "bun:test";
import { usedCss, withPageCss } from "@/server/agent/html/page-css";

const SHEET = [
    { css: ":root{--a:1}", needs: [[]] },
    { css: ".hero .title{color:red}", needs: [["hero", "title"]] },
    { css: ".menu,.hero{gap:1px}", needs: [["menu"], ["hero"]] },
    { css: ".modal{animation:pop 1s}", needs: [["modal"]] },
    {
        open: "@media (max-width:9px){",
        parts: [{ css: ".modal{top:0}", needs: [["modal"]] }],
    },
    { css: "@keyframes pop{to{top:0}}", keyframes: "pop" },
];
const LINK = '<link rel="stylesheet" crossorigin href="/assets/a.css">';

test("only the rules whose classes and ids are all in the page are kept, in order", () => {
    expect(usedCss(SHEET, new Set(["hero"]))).toBe(":root{--a:1}.menu,.hero{gap:1px}");
    expect(usedCss(SHEET, new Set(["modal"]))).toBe(
        ":root{--a:1}.modal{animation:pop 1s}@media (max-width:9px){.modal{top:0}}@keyframes pop{to{top:0}}",
    );
});

test("a known stylesheet no longer blocks, and still loads without scripts", async () => {
    const html = `${LINK}<body class="hero">`;
    const out = await withPageCss(html, Promise.resolve({ "/assets/a.css": SHEET }));
    expect(out).toContain("<style>:root{--a:1}.menu,.hero{gap:1px}</style>");
    expect(out).toContain('rel="preload" as="style" crossorigin href="/assets/a.css"');
    expect(out).toContain("onerror=\"this.dataset.failed=''\"");
    expect(out).toContain(`<noscript>${LINK}</noscript>`);
});

test("without a build the page is unchanged", async () => {
    expect(await withPageCss(LINK, Promise.resolve({}))).toBe(LINK);
});
