import { parsePrice } from "../currency";
import { type Failure, failure } from "../failure";
import type { PoliteFetcher } from "../fetch";
import { extractJsonLd } from "./jsonld";
import type { Extraction, Offer } from "./types";

// CubeMars product pages (an ECShop theme). The page and its JSON-LD state one
// headline price and not which option it is for: "Driver Board: NO" on one
// motor, none of the options in stock on another. The price of an option comes
// from the call the page itself makes when a buyer picks it (goods.php, which
// robots.txt allows). So a pinned option is read there, and when it cannot be
// read there is no price at all, never the headline one.

export interface PinnedOption {
    // The option group and the choice in it, exactly as the page words them.
    group: string;
    label: string;
}

interface OptionGroup {
    name: string;
    options: { id: string; label: string }[];
}

export const optionTitle = (o: PinnedOption): string => `${o.group}: ${o.label}`;

const clean = (s: string) =>
    s
        .replace(/\s+/g, " ")
        .replace(/[：:]\s*$/, "")
        .trim();

// The option buttons, e.g. "Driver Board" with "NO", "CAN" and "CAN FD".
export function optionGroups(html: string): OptionGroup[] {
    const groups: OptionGroup[] = [];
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
                const id = (el.getAttribute("id") ?? "").slice("xuan_a_".length);
                groups.at(-1)?.options.push({ id, label: "" });
            },
            text: (t) => {
                const o = groups.at(-1)?.options.at(-1);
                if (o) o.label += t.text;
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

// One choice, priced: {"result":"$298.90","attr_num":"200",..}. attr_num is
// the stock of that choice.
function offerOf(body: string, title: string, currency: string | null): Offer | null {
    let r: { result?: unknown; attr_num?: unknown } | null;
    try {
        r = JSON.parse(body);
    } catch {
        return null;
    }
    const p = typeof r?.result === "string" ? parsePrice(r.result) : null;
    if (!p) return null;
    const stock = /^\d+$/.test(String(r?.attr_num)) ? Number(r?.attr_num) : null;
    return {
        price: p.amount,
        currency: p.currency ?? currency,
        title,
        ...(p.hint ? { currencyHint: p.hint } : {}),
        ...(stock === null ? {} : { inStock: stock > 0 }),
    };
}

// Every choice of the pinned group with its own price, so that a renamed or
// missing choice goes to review with the ones there are.
export async function readOptions(
    fetcher: PoliteFetcher,
    url: string,
    html: string,
    want: PinnedOption,
): Promise<Extraction | Failure> {
    const failed = (why: string) =>
        failure("option", `pinned option "${optionTitle(want)}": ${why}`);
    const goods = /\bvar goodsId = (\d+);/.exec(html)?.[1];
    const groups = optionGroups(html);
    const matches = groups.filter((g) => g.name === want.group);
    if (!goods || matches.length !== 1)
        return failed(`no single "${want.group}" choice on the page`);
    const open = groups.find((g) => g.name !== want.group && g.options.length > 1);
    if (open) return failed(`the price also depends on "${open.name}"`);
    const currency = extractJsonLd(html).offers[0]?.currency ?? null;
    const choices = matches[0]?.options ?? [];
    const offers: Offer[] = [];
    for (const c of choices) {
        const attr = groups.map((g) => (g === matches[0] ? c.id : g.options[0]?.id));
        const res = await fetcher.get(
            new URL(
                `/goods.php?act=price&id=${goods}&attr=${attr.join(",")}&number=1`,
                url,
            ).toString(),
            "application/json",
        );
        const title = optionTitle({ group: want.group, label: c.label });
        const offer = res.ok ? offerOf(await res.text(), title, currency) : null;
        if (offer) offers.push(offer);
    }
    if (!offers.length) return failed("the shop gave no price for any choice");
    return {
        method: "selector",
        offers,
        ...(offers.length < choices.length
            ? { incomplete: `read ${offers.length} of ${choices.length} options` }
            : {}),
    };
}
