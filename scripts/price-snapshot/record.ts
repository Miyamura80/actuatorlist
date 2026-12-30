import type { PriceMethod, PriceRecord } from "../../src/prices/types";
import { type FxTable, toUsd } from "./currency";
import { optionTitle } from "./extract/cubemars";
import type { Extraction } from "./extract/types";
import type { Target } from "./targets";
import { type PricedOffer, pickOffer } from "./variant";

// One page read -> one history record, a failure, or a point held back for
// review. A point is held back when the variant pick is ambiguous or the
// price moved more than REVIEW_RATIO either way from the reference (the last
// recorded price, else the catalog's): the PR lists it for a person to add.

export const REVIEW_RATIO = 1.6;

export type Outcome =
    | { kind: "point"; record: PriceRecord }
    | {
          kind: "review";
          record: PriceRecord;
          reason: string;
          // Every variant on the page, when the pick among them is unclear.
          options?: { title: string; priceUsd: number }[];
      }
    | { kind: "failure"; reason: string };

export interface ReadInput {
    target: Target;
    extraction: Extraction | null;
    pageCurrency: string | null;
    error?: string;
    fx: FxTable;
    date: string;
    url: string;
    // "wayback" for back-fill points; else the extractor's method.
    method?: PriceMethod;
    referenceUsd: number | null;
    // Title of the variant last accepted into the history for this page.
    acceptedVariant?: string;
}

// Every offer in US dollars, or why not. One offer without a currency or a
// rate fails the page: picking among the rest could record the wrong
// variant as a clear match.
function priced(input: ReadInput): PricedOffer[] | string {
    const offers = input.extraction?.offers ?? [];
    const out: PricedOffer[] = [];
    for (const o of offers) {
        const { currencyHint, ...offer } = o;
        const currency = o.currency ?? input.pageCurrency ?? currencyHint;
        if (!currency) return "no currency on the page";
        const usd = toUsd(o.price, currency, input.fx);
        if (!usd) return `no FX rate for ${currency}`;
        out.push({ ...offer, currency, priceUsd: usd.priceUsd });
    }
    return out.length ? out : "no offers";
}

const unclear = (offers: PricedOffer[]): string =>
    offers.length > 1
        ? `${offers.length} variants, no clear match`
        : "the pinned variant is no longer listed";

// The title is kept on a single offer too when the page had variants before,
// so the next run still knows which one the series follows.
const variantOf = (o: PricedOffer, keep: boolean): { variant?: string } =>
    keep && o.title ? { variant: o.title } : {};

export function toOutcome(input: ReadInput): Outcome {
    if (!input.extraction)
        return { kind: "failure", reason: input.error ?? "no price found" };
    const offers = priced(input);
    if (typeof offers === "string") return { kind: "failure", reason: offers };
    // A pinned option is matched by its whole title: "CAN" is not "CAN FD".
    const { option } = input.target.override;
    const accepted = option ? optionTitle(option) : input.acceptedVariant;
    const pick = pickOffer(offers, {
        name: input.target.name,
        referenceUsd: input.referenceUsd,
        variant: input.target.override.variant,
        accepted,
    });
    if (!pick) return { kind: "failure", reason: "no offers" };
    const o = pick.offer;
    const fxRate = toUsd(1, o.currency as string, input.fx)?.fxRate ?? 1;
    const record: PriceRecord = {
        actuatorId: input.target.actuatorId,
        date: input.date,
        priceUsd: o.priceUsd,
        currency: o.currency as string,
        originalPrice: o.price,
        fxRate,
        url: input.url,
        method: input.method ?? input.extraction.method,
        ...(o.inStock === false ? { outOfStock: true } : {}),
        ...variantOf(o, offers.length > 1 || accepted !== undefined),
    };
    if (input.extraction.incomplete)
        return { kind: "review", record, reason: input.extraction.incomplete };
    if (pick.ambiguous)
        return {
            kind: "review",
            record,
            reason: unclear(offers),
            options: offers.map((x) => ({
                title: x.title ?? "(untitled)",
                priceUsd: x.priceUsd,
            })),
        };
    const ref = input.referenceUsd;
    if (ref && (o.priceUsd / ref > REVIEW_RATIO || ref / o.priceUsd > REVIEW_RATIO))
        return {
            kind: "review",
            record,
            reason: `price moved from $${ref} to $${o.priceUsd}`,
        };
    return { kind: "point", record };
}
