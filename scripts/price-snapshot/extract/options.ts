// The option buttons of a CubeMars product page (an ECShop theme): groups such
// as "Driver Board" with the choices "NO" and "CAN". The page shows one price
// and may mark no choice, so a reading has to say which one it is for.

export interface OptionGroup {
    name: string;
    options: { label: string; selected: boolean }[];
}

const clean = (s: string) =>
    s
        .replace(/\s+/g, " ")
        .replace(/[：:]\s*$/, "")
        .trim();

export function optionGroups(html: string): OptionGroup[] {
    const groups: OptionGroup[] = [];
    const last = () => groups.at(-1)?.options.at(-1);
    new HTMLRewriter()
        .on("#choose .dt", {
            element: () => {
                groups.push({ name: "", options: [] });
            },
            text: (t) => {
                const g = groups.at(-1);
                if (g) g.name += t.text;
            },
        })
        .on('#choose a[id^="xuan_a_"]', {
            element: (el) => {
                const selected = /cattsel|s-choosed/.test(
                    el.getAttribute("class") ?? "",
                );
                groups.at(-1)?.options.push({ label: "", selected });
            },
            text: (t) => {
                const o = last();
                if (o) o.label += t.text;
            },
        })
        .on('#choose input[id^="spec_value_"][checked]', {
            element: () => {
                const o = last();
                if (o) o.selected = true;
            },
        })
        .transform(html);
    return groups
        .filter((g) => g.options.length)
        .map((g) => ({
            name: clean(g.name),
            options: g.options.map((o) => ({ ...o, label: clean(o.label) })),
        }));
}
